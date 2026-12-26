<?php

namespace App\Http\Controllers\Api;

use App\Models\Order;
use App\Models\Product;
use App\Services\AuctionPayments;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StripeCheckoutWebhook
{
    public const CURRENCY = 'usd';

    // Fixed Sandbox rate, expressed as USD cents per JOD.
    public static function sandboxAmount(float $totalInJod): int
    {
        return (int) round($totalInJod * 141);
    }

    public static function confirmStorePayment(string $reference, array $session): void
    {
        DB::transaction(function () use ($reference, $session) {
            $order = Order::query()->where('stripe_checkout_reference', $reference)->whereNull('auction_id')->lockForUpdate()->first();
            if (! $order || $order->status !== 'awaiting_payment' || $order->payment_status !== 'pending') {
                return;
            }

            abort_unless(($session['client_reference_id'] ?? null) === $reference
                && ($session['livemode'] ?? null) === false
                && ($session['payment_status'] ?? null) === 'paid'
                && ($session['currency'] ?? null) === self::CURRENCY
                && ($session['amount_total'] ?? null) === self::sandboxAmount((float) $order->total)
                && (! $order->stripe_checkout_session_id || $order->stripe_checkout_session_id === ($session['id'] ?? null)), 400);

            // Checkout already reserved the stock for this order.
            $order->forceFill(['payment_status' => 'paid', 'status' => 'pending'])->save();
        }, 3);
    }

    public function __invoke(Request $request): JsonResponse
    {
        $secret = config('services.stripe.webhook_secret');
        abort_unless(is_string($secret) && $secret !== '', 503);

        $parts = explode(',', $request->header('Stripe-Signature', ''));
        $timestamp = null;
        $signatures = [];
        foreach ($parts as $part) {
            [$name, $value] = array_pad(explode('=', trim($part), 2), 2, '');
            if ($name === 't' && ctype_digit($value)) {
                $timestamp = $value;
            } elseif ($name === 'v1') {
                $signatures[] = $value;
            }
        }

        abort_unless($timestamp !== null && abs(time() - (int) $timestamp) <= 300, 400);
        $signature = hash_hmac('sha256', $timestamp.'.'.$request->getContent(), $secret);
        abort_unless(collect($signatures)->contains(fn ($candidate) => hash_equals($signature, $candidate)), 400);

        $type = $request->input('type');
        $session = $request->input('data.object', []);
        $reference = $session['client_reference_id'] ?? null;
        if (in_array($type, ['checkout.session.completed', 'checkout.session.expired'], true)
            && $request->input('livemode') === false && is_string($reference)) {
            $auctionOrder = Order::query()->where('stripe_checkout_reference', $reference)->whereNotNull('auction_id')->first();
            if ($auctionOrder) {
                app(AuctionPayments::class)->receive($auctionOrder, $session);

                return response()->json(['received' => true]);
            }

            if ($type === 'checkout.session.completed') {
                self::confirmStorePayment($reference, $session);

                return response()->json(['received' => true]);
            }

            DB::transaction(function () use ($reference) {
                $order = Order::query()->where('stripe_checkout_reference', $reference)->whereNull('auction_id')->lockForUpdate()->first();
                if (! $order || $order->status !== 'awaiting_payment' || $order->payment_status !== 'pending') {
                    return;
                }

                foreach ($order->items()->orderBy('product_id')->get() as $item) {
                    Product::query()->whereKey($item->product_id)->increment('stock', $item->quantity);
                }
                $order->forceFill(['payment_status' => 'failed', 'status' => 'cancelled'])->save();
            }, 3);
        }

        return response()->json(['received' => true]);
    }
}
