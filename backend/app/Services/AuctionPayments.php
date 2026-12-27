<?php

namespace App\Services;

use App\Http\Controllers\Api\StripeCheckoutWebhook;
use App\Models\Auction;
use App\Models\Order;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuctionPayments
{
    private const SHIPPING = 3;
    private const SESSIONS = 'https://api.stripe.com/v1/checkout/sessions';

    public function finalize(Auction $auction): Auction
    {
        if (! $this->needsFinalization($auction)) {
            return $auction;
        }

        return DB::transaction(function () use ($auction) {
            $auction = Auction::query()->lockForUpdate()->findOrFail($auction->id);
            if (! $this->needsFinalization($auction)) {
                return $auction;
            }

            $winner = $auction->bids()->orderByDesc('amount')->orderBy('id')->first();
            $auction->forceFill([
                'status' => 'closed',
                'winning_bid_id' => $winner?->id,
                'payment_due_at' => $winner ? Carbon::parse($auction->ends_at)->addHours(24) : null,
            ])->save();

            return $auction;
        }, 3);
    }

    private function needsFinalization(Auction $auction): bool
    {
        return ! Carbon::parse($auction->ends_at)->isFuture() && ($auction->status === 'open'
            || ($auction->status === 'closed' && ! $auction->winning_bid_id && $auction->bids()->exists()));
    }

    public function status(Auction $auction, ?int $customerId): array
    {
        $bid = $auction->status === 'closed' ? $auction->winningBid : null;
        $won = $bid && $customerId === (int) $bid->user_id;
        $deadline = $won ? $auction->payment_due_at : null;

        return [
            'has_winner' => $bid !== null,
            'you_won' => (bool) $won,
            'payment_status' => match (true) {
                ! $won => null,
                $auction->order?->payment_status === 'paid' => 'paid',
                $auction->payment_expired_at !== null => 'expired',
                ! $deadline->isFuture() => 'verifying',
                default => 'due',
            },
            'payment_due_at' => $deadline?->toIso8601String(),
            'winning_amount' => $won ? $bid->amount : null,
            'shipping_fee' => $won ? self::SHIPPING : null,
        ];
    }

    public function checkout(Auction $auction, int $customerId, string $email, array $shipping): ?string
    {
        $auction = $this->finalize($auction);

        return $this->withLockedAuction($auction->id, function (Auction $auction, ?Order $order) use ($customerId, $email, $shipping) {
            $winner = $auction->winningBid;
            abort_unless($auction->status === 'closed' && $winner && (int) $winner->user_id === $customerId, 403);
            if ($order?->payment_status === 'paid') {
                return null;
            }
            if ($auction->payment_expired_at || ! $auction->payment_due_at->isFuture()) {
                throw ValidationException::withMessages(['payment' => 'The payment window has ended.']);
            }

            abort_unless($auction->product->is_active, 409, 'The auction item is unavailable.');
            $stripe = $this->stripe();
            if ($order?->stripe_checkout_session_id) {
                $session = $stripe->get(self::SESSIONS.'/'.$order->stripe_checkout_session_id)->throw()->json();
                $this->applySession($order, $session);
                if ($order->payment_status === 'paid') {
                    return null;
                }
                if ($session['status'] === 'open') {
                    $order->forceFill($shipping)->save();

                    return $session['url'];
                }
                abort_unless($session['status'] === 'expired', 409, 'Stripe is still confirming the payment.');
            }

            if (! $order) {
                $order = $auction->order()->make()->forceFill($shipping + [
                    'user_id' => $customerId,
                    'subtotal' => $winner->amount,
                    'shipping_fee' => self::SHIPPING,
                    'total' => (float) $winner->amount + self::SHIPPING,
                    'payment_method' => 'stripe',
                    'payment_status' => 'pending',
                    'status' => 'awaiting_payment',
                ]);
                $order->save();
                $order->items()->make()->forceFill([
                    'product_id' => $auction->product_id,
                    'product_name' => $auction->product->name,
                    'unit_cost' => $auction->product->cost_price,
                    'unit_price' => $winner->amount,
                    'quantity' => 1,
                ])->save();
            } else {
                $order->forceFill($shipping)->save();
            }

            $reference = (string) Str::uuid();
            $storefront = rtrim(config('services.stripe.storefront_url'), '/');
            $parameters = [
                'mode' => 'payment',
                'allowed_payment_method_types' => ['card'],
                'client_reference_id' => $reference,
                'customer_email' => $email,
                'success_url' => $storefront.'/shop/profile?section=orders&checkout_session={CHECKOUT_SESSION_ID}',
                'cancel_url' => $storefront.'/shop/checkout?auction='.$auction->id.'&payment=cancelled',
                'line_items' => [[
                    'quantity' => 1,
                    'price_data' => [
                        'currency' => StripeCheckoutWebhook::CURRENCY,
                        'unit_amount' => StripeCheckoutWebhook::sandboxAmount((float) $order->total),
                        'product_data' => ['name' => $auction->product->name.' (Auction)'],
                    ],
                ]],
            ];
            if ($auction->payment_due_at->gt(now()->addMinutes(31))) {
                // Leave room for clock differences at Stripe's 24-hour session limit.
                $parameters['expires_at'] = min($auction->payment_due_at->timestamp, now()->addMinutes(1435)->timestamp);
            }
            $session = $stripe->asForm()->post(self::SESSIONS, $parameters)->throw()->json();
            abort_unless(is_string($session['id'] ?? null) && is_string($session['url'] ?? null), 502);
            $order->forceFill([
                'stripe_checkout_reference' => $reference,
                'stripe_checkout_session_id' => $session['id'],
            ])->save();

            return $session['url'];
        });
    }

    public function receive(Order $candidate, array $session): void
    {
        $this->withLockedAuction($candidate->auction_id, function (Auction $auction, ?Order $order) use ($session) {
            if ($order && $order->stripe_checkout_session_id === ($session['id'] ?? null)) {
                $this->applySession($order, $session);
            }
        });
    }

    public function expire(Auction $candidate): void
    {
        $this->withLockedAuction($candidate->id, function (Auction $auction, ?Order $order) {
            if ($auction->payment_expired_at || ! $auction->payment_due_at || $auction->payment_due_at->isFuture()
                || $order?->payment_status === 'paid') {
                return;
            }

            if ($order?->stripe_checkout_session_id) {
                $stripe = $this->stripe();
                $url = self::SESSIONS.'/'.$order->stripe_checkout_session_id;
                $session = $stripe->get($url)->throw()->json();
                if ($session['status'] === 'open') {
                    $response = $stripe->asForm()->post($url.'/expire');
                    // A payment can complete while Stripe processes the expiration request.
                    $session = $response->successful() ? $response->json() : $stripe->get($url)->throw()->json();
                }
                $this->applySession($order, $session);
                if ($session['status'] !== 'expired') {
                    return;
                }
            }

            $order?->forceFill(['status' => 'cancelled', 'payment_status' => 'failed'])->save();
            $auction->forceFill(['payment_expired_at' => now()])->save();
        });
    }

    private function applySession(Order $order, array $session): void
    {
        if ($order->payment_status !== 'pending' || ($session['status'] ?? null) !== 'complete') {
            return;
        }
        abort_unless(($session['payment_status'] ?? null) === 'paid'
            && ($session['livemode'] ?? true) === false
            && ($session['currency'] ?? null) === StripeCheckoutWebhook::CURRENCY
            && ($session['amount_total'] ?? null) === StripeCheckoutWebhook::sandboxAmount((float) $order->total), 400);
        $order->forceFill(['payment_status' => 'paid', 'status' => 'pending'])->save();
    }

    private function withLockedAuction(int $id, callable $action): mixed
    {
        return DB::transaction(function () use ($id, $action) {
            $auction = Auction::query()->lockForUpdate()->findOrFail($id);

            return $action($auction, $auction->order()->lockForUpdate()->first());
        });
    }

    private function stripe(): PendingRequest
    {
        $key = config('services.stripe.secret');
        if (! is_string($key) || ! str_starts_with($key, 'sk_test_') || blank(config('services.stripe.webhook_secret'))
            || blank(config('services.stripe.storefront_url'))) {
            throw ValidationException::withMessages(['payment_method' => 'Test card payments are not configured yet.']);
        }

        return Http::withToken($key)->timeout(8);
    }
}
