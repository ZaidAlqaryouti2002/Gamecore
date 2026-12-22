<?php

namespace App\Http\Controllers\Api;

use App\Models\Auction;
use App\Services\AuctionPayments;
use Illuminate\Http\Client\HttpClientException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StoreAuctionController
{
    public function __construct(private AuctionPayments $payments) {}

    public function index(): JsonResponse
    {
        $auctions = Auction::query()->where('status', 'open')->where('starts_at', '<=', now())
            ->where('ends_at', '>', now())
            ->whereHas('product', fn ($query) => $query->where('is_active', true)->where('condition', 'used'))
            ->with('product.images')->withMax('bids', 'amount')->withCount('bids')->orderBy('ends_at')->get();

        return response()->json(['data' => $auctions->map(fn (Auction $auction) => $this->data($auction))]);
    }

    public function show(Request $request, Auction $auction): JsonResponse
    {
        abort_unless(in_array($auction->status, ['open', 'closed'], true)
            && Carbon::parse($auction->starts_at)->lte(now()) && $auction->product->is_active, 404);
        abort_if($auction->status === 'open' && Carbon::parse($auction->ends_at)->isFuture()
            && $auction->product->condition !== 'used', 404);

        $auction = $this->payments->finalize($auction);
        $auction->load(['product.images' => fn ($images) => $images->orderBy('sort_order')->orderBy('id'), 'winningBid', 'order'])->loadMax('bids', 'amount')->loadCount('bids');

        return response()->json(['data' => $this->data($auction)
            + $this->payments->status($auction, $request->user('customer')?->id)
            + [
                'description' => $auction->product->description,
                'images' => $auction->product->images->pluck('image_path')->map(fn ($path) => asset($path))->values(),
                'mediaManaged' => (bool) $auction->product->media_managed,
            ]]);
    }

    public function myBids(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $auctions = Auction::query()->whereHas('bids', fn ($query) => $query->where('user_id', $userId))
            ->with('product')->withMax('bids', 'amount')
            ->withMax(['bids as my_amount' => fn ($query) => $query->where('user_id', $userId)], 'amount')
            ->latest('ends_at')->limit(15)->get();

        return response()->json(['data' => $auctions->map(function (Auction $auction) use ($userId) {
            $amount = $auction->my_amount;
            $leading = $this->cents($amount) === $this->cents($auction->bids_max_amount);
            $auction = $this->payments->finalize($auction);
            $payment = $this->payments->status($auction, $userId);

            return [
                'id' => $auction->id,
                'name' => $auction->product->name,
                'amount' => $amount,
                'status' => match ($payment['payment_status']) {
                    'due' => 'Won · Payment due',
                    'paid' => 'Paid',
                    'expired' => 'Payment expired',
                    'verifying' => 'Checking payment',
                    default => match ($auction->status) {
                        'cancelled' => 'Cancelled',
                        'closed' => 'Ended',
                        default => $leading ? 'Leading' : 'Outbid',
                    },
                },
                'payment_due_at' => $payment['payment_due_at'],
                'payment_status' => $payment['payment_status'],
            ];
        })]);
    }

    public function checkout(Request $request, Auction $auction): JsonResponse
    {
        $fields = $request->validate([
            'recipient_name' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'string', 'max:20'],
            'city' => ['required', 'string', 'max:80'],
            'shipping_address' => ['required', 'string', 'max:255'],
        ]);

        try {
            $url = $this->payments->checkout($auction, $request->user()->id, $request->user()->email, $fields);
        } catch (HttpClientException) {
            throw ValidationException::withMessages(['payment_method' => 'Could not open Stripe. You can try again before the payment deadline.']);
        }

        return response()->json(['data' => ['checkout_url' => $url]]);
    }

    public function bid(Request $request, Auction $auction): JsonResponse
    {
        $amount = $request->validate(['amount' => ['required', 'numeric', 'decimal:0,2', 'between:0,99999999.99']])['amount'];

        return DB::transaction(function () use ($request, $auction, $amount) {
            $auction = Auction::query()->lockForUpdate()->findOrFail($auction->id);
            if ($auction->status !== 'open' || Carbon::parse($auction->starts_at)->gt(now())
                || Carbon::parse($auction->ends_at)->lte(now()) || ! $auction->product->is_active
                || $auction->product->condition !== 'used') {
                throw ValidationException::withMessages(['amount' => 'This auction is no longer open.']);
            }
            $highest = $auction->bids()->max('amount');
            $minimum = $this->minimumBidInCents($auction, $highest);

            if ($this->cents($amount) < $minimum) {
                throw ValidationException::withMessages(['amount' => 'The minimum bid is '.number_format($minimum / 100, 2).' JOD.']);
            }
            $auction->bids()->make()->forceFill(['user_id' => $request->user()->id, 'amount' => $amount])->save();

            return response()->json(['message' => 'Bid placed.'], 201);
        }, 3);
    }

    private function minimumBidInCents(Auction $auction, $highest): int
    {
        return $highest === null ? $this->cents($auction->starting_price) : $this->cents($highest) + 100;
    }

    private function cents($amount): int
    {
        return (int) round((float) $amount * 100);
    }

    private function data(Auction $auction): array
    {
        $highest = $auction->bids_max_amount;
        $image = $auction->product->images->firstWhere('is_primary', true) ?? $auction->product->images->first();

        return [
            'id' => $auction->id,
            'name' => $auction->product->name,
            'condition' => $auction->product->condition,
            'image' => $image ? asset($image->image_path) : null,
            'platform' => $auction->product->platform,
            'bid_count' => $auction->bids_count,
            'starting_price' => $auction->starting_price,
            'highest_bid' => $highest,
            'minimum_bid' => $this->minimumBidInCents($auction, $highest) / 100,
            'ends_at' => Carbon::parse($auction->ends_at)->toIso8601String(),
            'ended' => $auction->status === 'closed' || Carbon::parse($auction->ends_at)->lte(now()),
        ];
    }
}
