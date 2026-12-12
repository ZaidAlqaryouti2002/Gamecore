<?php

namespace App\Http\Controllers\Api;

use App\Models\Auction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StoreAuctionController
{
    public function index(): JsonResponse
    {
        $auctions = Auction::query()->where('status', 'open')->where('starts_at', '<=', now())
            ->where('ends_at', '>', now())->whereHas('product', fn ($query) => $query->where('is_active', true))
            ->with('product.images')->withMax('bids', 'amount')->withCount('bids')->orderBy('ends_at')->get();

        return response()->json(['data' => $auctions->map(fn (Auction $auction) => $this->data($auction))]);
    }

    public function show(Request $request, Auction $auction): JsonResponse
    {
        abort_unless(in_array($auction->status, ['open', 'closed'], true)
            && Carbon::parse($auction->starts_at)->lte(now()) && $auction->product->is_active, 404);

        $auction->load('product.images')->loadMax('bids', 'amount')->loadCount('bids');
        $data = $this->data($auction);
        $winner = $data['ended'] ? $auction->bids()->orderByDesc('amount')->orderBy('id')->first() : null;

        return response()->json(['data' => $data + [
            'description' => $auction->product->description,
            'winner' => $winner ? 'Bidder #'.$winner->user_id : null,
            'you_won' => $winner !== null && (int) $request->user('customer')?->id === (int) $winner->user_id,
        ]]);
    }

    public function myBids(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $auctions = Auction::query()->whereHas('bids', fn ($query) => $query->where('user_id', $userId))
            ->with('product')->withMax('bids', 'amount')
            ->withMax(['bids as my_amount' => fn ($query) => $query->where('user_id', $userId)], 'amount')
            ->latest('ends_at')->limit(15)->get();

        return response()->json(['data' => $auctions->map(function (Auction $auction) {
            $leading = $this->cents($auction->my_amount) === $this->cents($auction->bids_max_amount);
            $ended = $auction->status === 'closed' || Carbon::parse($auction->ends_at)->lte(now());

            return [
                'id' => $auction->id,
                'name' => $auction->product->name,
                'amount' => $auction->my_amount,
                'status' => $auction->status === 'cancelled' ? 'Cancelled'
                    : ($ended ? ($leading ? 'Won' : 'Ended') : ($leading ? 'Leading' : 'Outbid')),
            ];
        })]);
    }

    public function bid(Request $request, Auction $auction): JsonResponse
    {
        $amount = $request->validate(['amount' => ['required', 'numeric', 'decimal:0,2', 'between:0,99999999.99']])['amount'];

        return DB::transaction(function () use ($request, $auction, $amount) {
            $auction = Auction::query()->lockForUpdate()->findOrFail($auction->id);
            if ($auction->status !== 'open' || Carbon::parse($auction->starts_at)->gt(now())
                || Carbon::parse($auction->ends_at)->lte(now()) || ! $auction->product->is_active) {
                throw ValidationException::withMessages(['amount' => 'This auction is no longer open.']);
            }
            $highest = $auction->bids()->max('amount');
            $minimum = $highest === null ? $this->cents($auction->starting_price)
                : $this->cents($highest) + $this->cents($auction->min_increment);

            if ($this->cents($amount) < $minimum) {
                throw ValidationException::withMessages(['amount' => 'The minimum bid is '.number_format($minimum / 100, 2).' JOD.']);
            }
            $auction->bids()->make()->forceFill(['user_id' => $request->user()->id, 'amount' => $amount])->save();

            return response()->json(['message' => 'Bid placed.'], 201);
        }, 3);
    }

    private function cents($amount): int
    {
        return (int) round((float) $amount * 100);
    }

    private function data(Auction $auction): array
    {
        $highest = $auction->bids_max_amount;
        $image = $auction->product->images->firstWhere('is_primary', true);

        return [
            'id' => $auction->id,
            'name' => $auction->product->name,
            'condition' => $auction->product->condition,
            'image' => $image ? asset($image->image_path) : null,
            'platform' => $auction->product->platform,
            'bid_count' => $auction->bids_count,
            'starting_price' => $auction->starting_price,
            'highest_bid' => $highest,
            'minimum_bid' => ($highest === null ? $this->cents($auction->starting_price)
                : $this->cents($highest) + $this->cents($auction->min_increment)) / 100,
            'ends_at' => Carbon::parse($auction->ends_at)->toIso8601String(),
            'ended' => $auction->status === 'closed' || Carbon::parse($auction->ends_at)->lte(now()),
        ];
    }
}
