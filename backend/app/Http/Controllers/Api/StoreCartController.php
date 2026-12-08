<?php

namespace App\Http\Controllers\Api;

use App\Models\Cart;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StoreCartController
{
    public function show(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->items($request->user()->cart)]);
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $quantity = (int) $request->validate(['quantity' => ['required', 'integer', 'between:0,4294967295']])['quantity'];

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

            return response()->json(['data' => $this->items($cart)]);
        }, 3);
    }

    public function checkout(Request $request): JsonResponse
    {
        $fields = $request->validate([
            'recipient_name' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'string', 'max:20'],
            'city' => ['required', 'string', 'max:80'],
            'shipping_address' => ['required', 'string', 'max:255'],
        ]);

        return DB::transaction(function () use ($request, $fields) {
            $cart = $this->lockCart($request);
            $items = $cart->items()->orderBy('product_id')->get();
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
                    'unit_price' => $price,
                    'quantity' => $item->quantity,
                ];
                $product->decrement('stock', $item->quantity);
            }

            $order = $request->user()->orders()->make()->forceFill($fields + [
                'subtotal' => $subtotal / 100,
                'shipping_fee' => 3,
                'total' => ($subtotal + 300) / 100,
                'payment_method' => 'cod',
                'payment_status' => 'pending',
                'status' => 'pending',
            ]);
            $order->save();
            foreach ($lines as $line) {
                $order->items()->make()->forceFill($line)->save();
            }
            $cart->items()->delete();

            return response()->json(['data' => $order->only(['id', 'total', 'status'])], 201);
        }, 3);
    }

    public function orders(Request $request): JsonResponse
    {
        return response()->json(['data' => $request->user()->orders()->latest()->paginate(
            15, ['id', 'total', 'status', 'created_at']
        )]);
    }

    private function lockCart(Request $request): Cart
    {
        $request->user()->newQuery()->whereKey($request->user()->id)->lockForUpdate()->firstOrFail();

        return $request->user()->cart()->firstOrCreate();
    }

    private function checkStock(Product $product, int $quantity): void
    {
        if (! $product->is_active || ! $product->category()->where('is_active', true)->exists()
            || $product->stock < $quantity || $product->auctions()->where('status', 'open')->exists()) {
            throw ValidationException::withMessages(['quantity' => 'Availability changed for '.$product->name.'.']);
        }
    }

    private function items(?Cart $cart): array
    {
        return $cart?->items()->orderBy('id')->get()->map(fn ($item) => [
            'id' => $item->product_id,
            'quantity' => $item->quantity,
        ])->all() ?? [];
    }
}
