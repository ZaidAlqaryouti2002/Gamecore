<?php

namespace App\Http\Controllers\Api;

use App\Models\Cart;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class StoreCartController
{
    private const GUEST_CART = 'store.guest_cart';
    public function show(Request $request): JsonResponse
    {
        $customer = $request->user('customer');
        $items = $customer?->is_active
            ? $this->items($customer->cart)
            : array_values($request->session()->get(self::GUEST_CART, []));

        return $this->cartResponse($items);
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $quantity = (int) $request->validate(['quantity' => ['required', 'integer', 'between:0,4294967295']])['quantity'];

        $customer = $request->user('customer');
        if (! $customer?->is_active) {
            $items = $request->session()->get(self::GUEST_CART, []);
            if ($quantity > 0) {
                $this->checkStock($product, $quantity);
                $items[$product->id] = ['id' => $product->id, 'quantity' => $quantity];
            } else {
                unset($items[$product->id]);
            }
            $request->session()->put(self::GUEST_CART, $items);

            return $this->cartResponse(array_values($items));
        }

        return DB::transaction(function () use ($request, $product, $quantity) {
            $cart = $this->lockCart($request);
            if ($quantity === 0) {
                $cart->items()->where('product_id', $product->id)->delete();
            } else {
                $product = Product::query()->lockForUpdate()->findOrFail($product->id);
                $this->checkStock($product, $quantity);
                $item = ($cart->items()->where('product_id', $product->id)->first()
                    ?? $cart->items()->make()->forceFill(['product_id' => $product->id]));
                $item->forceFill(['quantity' => $quantity])->save();
            }

            return $this->cartResponse($this->items($cart));
        }, 3);
    }

    public function claim(Request $request): JsonResponse
    {
        $guestItems = $request->session()->get(self::GUEST_CART, []);
        if ($guestItems === []) {
            return $this->show($request);
        }

        $items = DB::transaction(function () use ($request, $guestItems) {
            $cart = $this->lockCart($request);
            $products = Product::query()->whereKey(array_keys($guestItems))
                ->where('is_active', true)->where('auction_only', false)->whereHas('category', fn ($query) => $query->where('is_active', true))
                ->whereDoesntHave('auctions', fn ($query) => $query->blocksStorePurchase())
                ->orderBy('id')->lockForUpdate()->get();

            foreach ($products as $product) {
                $item = $cart->items()->where('product_id', $product->id)->first();
                $quantity = min($product->stock, $guestItems[$product->id]['quantity']);
                if ($quantity > 0 && $quantity > ($item?->quantity ?? 0)) {
                    ($item ?? $cart->items()->make())->forceFill([
                        'product_id' => $product->id,
                        'quantity' => $quantity,
                    ])->save();
                }
            }

            return $this->items($cart);
        }, 3);

        $request->session()->forget(self::GUEST_CART);

        return $this->cartResponse($items);
    }

    public function checkout(Request $request): JsonResponse
    {
        $fields = $request->validate([
            'recipient_name' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'string', 'max:20'],
            'city' => ['required', 'string', 'max:80'],
            'shipping_address' => ['required', 'string', 'max:255'],
        ]);

        $payment = $request->validate([
            'payment_method' => ['sometimes', 'in:cod,stripe'],
            'buy_product' => ['sometimes', 'required', 'integer', 'min:1'],
        ]);
        $buyProduct = $payment['buy_product'] ?? null;
        $method = $payment['payment_method'] ?? 'cod';
        if ($buyProduct !== null && $method !== 'stripe') {
            throw ValidationException::withMessages(['payment_method' => 'Direct purchases require Stripe.']);
        }
        $stripe = $method === 'stripe';
        $key = config('services.stripe.secret');
        if ($stripe && (! is_string($key) || ! str_starts_with($key, 'sk_test_')
            || ! filled(config('services.stripe.webhook_secret')))) {
            throw ValidationException::withMessages(['payment_method' => 'Test card payments are not configured yet.']);
        }

        return DB::transaction(function () use ($request, $fields, $method, $stripe, $key, $buyProduct) {
            $cart = $buyProduct === null ? $this->lockCart($request) : null;
            $items = $cart
                ? $cart->items()->orderBy('product_id')->get()
                : collect([(object) ['product_id' => $buyProduct, 'quantity' => 1]]);
            if ($items->isEmpty()) {
                throw ValidationException::withMessages(['cart' => 'Your cart is empty.']);
            }

            $lines = [];
            $subtotal = 0;
            foreach ($items as $item) {
                $product = Product::query()->lockForUpdate()->findOrFail($item->product_id);
                $this->checkStock($product, $item->quantity);
                $price = $product->sale_price ?? $product->price;
                $subtotal += (int) round((float) $price * 100) * $item->quantity;
                $lines[] = [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'unit_cost' => $product->cost_price,
                    'unit_price' => $price,
                    'quantity' => $item->quantity,
                ];
                $product->decrement('stock', $item->quantity);
            }

            $order = $request->user()->orders()->make()->forceFill($fields + [
                'subtotal' => $subtotal / 100,
                'shipping_fee' => 3,
                'total' => ($subtotal + 300) / 100,
                'payment_method' => $method,
                'payment_status' => 'pending',
                'status' => $stripe ? 'awaiting_payment' : 'pending',
            ]);
            $order->save();
            foreach ($lines as $line) {
                $order->items()->make()->forceFill($line)->save();
            }
            $checkoutUrl = null;
            if ($stripe) {
                $reference = (string) Str::uuid();
                $order->forceFill(['stripe_checkout_reference' => $reference])->save();
                $storefront = rtrim(config('services.stripe.storefront_url'), '/');
                try {
                    $checkout = Http::asForm()->withToken($key)->timeout(8)->post('https://api.stripe.com/v1/checkout/sessions', [
                        'mode' => 'payment',
                        'allowed_payment_method_types' => ['card'],
                        'client_reference_id' => $reference,
                        'customer_email' => $request->user()->email,
                        'success_url' => $storefront.'/shop/profile?section=orders&checkout_session={CHECKOUT_SESSION_ID}',
                        'cancel_url' => $storefront.'/shop/checkout?payment=cancelled',
                        'expires_at' => now()->addMinutes(31)->timestamp,
                        'line_items' => [[
                            'quantity' => 1,
                            'price_data' => [
                                'currency' => StripeCheckoutWebhook::CURRENCY,
                                'unit_amount' => StripeCheckoutWebhook::sandboxAmount((float) $order->total),
                                'product_data' => ['name' => 'GameCore Order #GC-'.$order->id],
                            ],
                        ]],
                    ]);
                } catch (ConnectionException) {
                    throw ValidationException::withMessages([
                        'payment_method' => 'Could not connect to Stripe. Your cart is unchanged. Please try again.',
                    ]);
                }
                $checkoutUrl = $checkout->json('url');
                if (! $checkout->successful() || ! is_string($checkoutUrl)) {
                    $message = $checkout->json('error.param') === 'line_items[0][price_data][currency]'
                        ? 'Test card payments in USD are unavailable on the connected Stripe account. Your cart is unchanged.'
                        : 'Stripe could not start checkout. Your cart is unchanged.';
                    throw ValidationException::withMessages(['payment_method' => $message]);
                }
                $order->forceFill(['stripe_checkout_session_id' => $checkout->json('id')])->save();
            }

            $cart?->items()->delete();

            return response()->json(['data' => $order->only(['id', 'total', 'status']) + ['checkout_url' => $checkoutUrl]], 201);
        }, 3);
    }

    public function orders(Request $request): JsonResponse
    {
        return response()->json(['data' => $request->user('customer')->orders()
            ->with(['items:id,order_id,product_name,unit_price,quantity', 'statusHistory:id,order_id,previous_status,status,created_at'])
            ->latest()->paginate(15, [
                'id', 'subtotal', 'shipping_fee', 'total', 'status', 'created_at',
                'auction_id', 'payment_method', 'payment_status', 'tracking_number',
            ])]);
    }

    public function confirmCheckout(Request $request): JsonResponse
    {
        $input = $request->validate([
            'session_id' => ['required_without:order_ids', 'prohibits:order_ids', 'string', 'max:255', 'regex:/\Acs_test_[A-Za-z0-9_]+\z/'],
            'order_ids' => ['required_without:session_id', 'array', 'list', 'min:1', 'max:15'],
            'order_ids.*' => ['required', 'integer', 'distinct', 'min:1'],
        ]);
        $orders = $request->user('customer')->orders()
            ->where('payment_method', 'stripe')->whereNotNull('stripe_checkout_session_id');
        if (isset($input['order_ids'])) {
            $confirmed = [];
            $attempts = 0;
            foreach ($orders->whereKey($input['order_ids'])->where('status', 'awaiting_payment')
                ->where('payment_status', 'pending')->latest('id')->get() as $order) {
                if (! Cache::add('store:checkout:confirm:'.$order->id, true, 25)) {
                    continue;
                }
                if ($this->syncCheckoutOrder($order)) {
                    $confirmed[] = $order->id;
                }
                if (++$attempts === 3) {
                    break;
                }
            }

            return response()->json(['data' => ['confirmed' => $confirmed]]);
        }

        $order = $orders->where('stripe_checkout_session_id', $input['session_id'])->firstOrFail();
        $this->syncCheckoutOrder($order);

        return response()->json(['data' => $order->only(['id', 'payment_status'])]);
    }

    private function syncCheckoutOrder(Order $order): bool
    {
        $key = config('services.stripe.secret');
        if ($order->status === 'awaiting_payment' && $order->payment_status === 'pending'
            && is_string($key) && str_starts_with($key, 'sk_test_')) {
            try {
                $response = Http::withToken($key)->timeout(4)
                    ->get('https://api.stripe.com/v1/checkout/sessions/'.$order->stripe_checkout_session_id);
                if ($response->successful() && $response->json('payment_status') === 'paid') {
                    if ($order->auction_id) {
                        app(\App\Services\AuctionPayments::class)->receive($order, $response->json());
                    } else {
                        StripeCheckoutWebhook::confirmStorePayment($order->stripe_checkout_reference, $response->json());
                    }
                    $order->refresh();
                }
            } catch (ConnectionException) {
                // Order history remains available while Stripe is unreachable.
            }
        }

        return $order->payment_status === 'paid';
    }

    private function lockCart(Request $request): Cart
    {
        $customer = $request->user('customer');
        $customer->newQuery()->whereKey($customer->id)->lockForUpdate()->firstOrFail();

        return $customer->cart()->firstOrCreate();
    }

    private function checkStock(Product $product, int $quantity): void
    {
        if (! $product->is_active || $product->auction_only || ! $product->category()->where('is_active', true)->exists()
            || $product->stock < $quantity || $product->auctions()->blocksStorePurchase()->exists()) {
            throw ValidationException::withMessages(['quantity' => 'Availability changed for '.$product->name.'.']);
        }
    }

    private function cartResponse(array $items): JsonResponse
    {
        // A cart can outlive a listing. Keep its name available for removal.
        $names = Product::query()->whereKey(array_column($items, 'id'))->pluck('name', 'id');
        foreach ($items as $index => $item) {
            $items[$index]['name'] = $names->get($item['id']);
        }

        return response()->json(['data' => $items]);
    }

    private function items(?Cart $cart): array
    {
        return $cart?->items()->orderBy('id')->get()->map(fn ($item) => [
            'id' => $item->product_id,
            'quantity' => $item->quantity,
        ])->all() ?? [];
    }
}
