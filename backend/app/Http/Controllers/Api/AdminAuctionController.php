<?php

namespace App\Http\Controllers\Api;

use App\Models\Auction;
use App\Models\Product;
use App\Services\AuctionPayments;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AdminAuctionController
{
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'in:scheduled,open,ended,cancelled'],
        ]);
        $query = Auction::query()->with('product:id,name,sku')->withCount('bids');
        $search = $filters['search'] ?? null;
        if ($search !== null && $search !== '') {
            $query->whereHas('product', fn (Builder $product) => $product->where('name', 'like', '%'.$search.'%')
                ->orWhere('sku', 'like', '%'.$search.'%'));
        }
        $now = now();
        match ($filters['status'] ?? null) {
            'scheduled' => $query->where('status', 'open')->where('starts_at', '>', $now),
            'open' => $query->where('status', 'open')->where('starts_at', '<=', $now)->where('ends_at', '>', $now),
            'ended' => $query->where(fn (Builder $ended) => $ended->where('status', 'closed')
                ->orWhere(fn (Builder $open) => $open->where('status', 'open')->where('ends_at', '<=', $now))),
            'cancelled' => $query->where('status', 'cancelled'),
            default => null,
        };
        $auctions = $query->latest('id')->paginate(15);

        return response()->json($auctions->through(fn (Auction $auction) => [
            'id' => $auction->id,
            'product' => $auction->product,
            'starting_price' => $auction->starting_price,
            'starts_at' => Carbon::parse($auction->starts_at)->toIso8601String(),
            'ends_at' => Carbon::parse($auction->ends_at)->toIso8601String(),
            'status' => $auction->status,
            'bids_count' => $auction->bids_count,
        ]));
    }

    public function products(Request $request): JsonResponse
    {
        $search = $request->validate(['search' => ['nullable', 'string', 'max:100']])['search'] ?? null;
        $products = $this->eligibleProducts();
        if ($search !== null && $search !== '') {
            $products->where(fn (Builder $query) => $query->where('name', 'like', '%'.$search.'%')
                ->orWhere('sku', 'like', '%'.$search.'%'));
        }

        return response()->json($products->orderBy('name')->orderBy('id')
            ->paginate(8, ['id', 'name', 'sku', 'cost_price'])
            ->through(fn (Product $product) => $product->makeVisible('cost_price')));
    }

    public function store(Request $request): JsonResponse
    {
        $fields = $request->validate([
            'product_id' => ['required', 'integer'],
            'new_product' => ['prohibited'],
            'starting_price' => ['required', 'numeric', 'decimal:0,2', 'between:0.01,99999999.99'],
            'starts_at' => ['required', 'date_format:Y-m-d\TH:i:sP'],
            'ends_at' => ['required', 'date_format:Y-m-d\TH:i:sP', 'after:starts_at', 'after:now'],
        ]);

        $auction = DB::transaction(function () use ($fields) {
            $product = $this->lockEligibleProduct($fields['product_id']);

            $auction = $product->auctions()->make()->forceFill([
                'starting_price' => $fields['starting_price'],
                'min_increment' => 1,
                'starts_at' => Carbon::parse($fields['starts_at'])->setTimezone(config('app.timezone')),
                'ends_at' => Carbon::parse($fields['ends_at'])->setTimezone(config('app.timezone')),
                'status' => 'open',
            ]);
            $auction->save();

            return $auction;
        });

        return response()->json(['data' => $auction], 201);
    }

    private function lockEligibleProduct(int $id): Product
    {
        $product = Product::query()->lockForUpdate()->find($id);
        if (! $product || ! $this->eligibleProducts()->whereKey($product->id)->exists()) {
            throw ValidationException::withMessages([
                'product_id' => 'Choose an available used product that has not been sold or reserved in an auction.',
            ]);
        }

        return $product;
    }

    public function show(Auction $auction, AuctionPayments $payments): JsonResponse
    {
        $auction = $payments->finalize($auction);
        $auction->load(['product:id,name,sku,condition,is_active,cost_price', 'winningBid.user:id,name', 'order:id,auction_id,payment_status,status']);
        $auction->loadCount('bids')->loadMax('bids', 'amount');

        return response()->json(['data' => [
            'id' => $auction->id,
            'cost_price' => $auction->product->cost_price,
            'product' => $auction->product->only(['id', 'name', 'sku']),
            'starting_price' => $auction->starting_price,
            'highest_bid' => $auction->bids_max_amount,
            'bids_count' => $auction->bids_count,
            'starts_at' => Carbon::parse($auction->starts_at)->toIso8601String(),
            'ends_at' => Carbon::parse($auction->ends_at)->toIso8601String(),
            'status' => $auction->status,
            'winner' => $auction->winningBid?->user,
            'payment_due_at' => $auction->payment_due_at?->toIso8601String(),
            'payment_status' => match (true) {
                $auction->order?->payment_status === 'paid' => 'paid',
                $auction->payment_expired_at !== null => 'expired',
                $auction->payment_due_at?->isPast() ?? false => 'deadline passed',
                $auction->winning_bid_id !== null => 'awaiting payment',
                default => null,
            },
            'order' => $auction->order,
            'can_change_schedule' => $this->canChangeSchedule($auction),
            'can_relist' => $this->canRelist($auction, $auction->product),
        ]]);
    }

    public function bids(Auction $auction): JsonResponse
    {
        return response()->json($auction->bids()->with('user:id,name')->latest('id')->paginate(15)
            ->through(fn ($bid) => [
                'id' => $bid->id,
                'bidder' => $bid->user,
                'amount' => $bid->amount,
                'created_at' => $bid->created_at?->toIso8601String(),
            ]));
    }

    public function reschedule(Request $request, Auction $auction): JsonResponse
    {
        $fields = $request->validate([
            'starts_at' => ['required', 'date_format:Y-m-d\TH:i:sP', 'after:now'],
            'ends_at' => ['required', 'date_format:Y-m-d\TH:i:sP', 'after:starts_at'],
        ]);

        DB::transaction(function () use ($auction, $fields) {
            $record = Auction::query()->lockForUpdate()->findOrFail($auction->id);
            $this->requireScheduled($record);
            $starts = Carbon::parse($fields['starts_at'])->setTimezone(config('app.timezone'));
            if (! $starts->isFuture()) {
                throw ValidationException::withMessages(['starts_at' => 'Choose a future start time.']);
            }
            $record->forceFill([
                'starts_at' => $starts,
                'ends_at' => Carbon::parse($fields['ends_at'])->setTimezone(config('app.timezone')),
            ])->save();
        });

        return response()->json(['message' => 'Auction schedule updated.']);
    }

    public function cancel(Auction $auction): JsonResponse
    {
        DB::transaction(function () use ($auction) {
            $record = Auction::query()->lockForUpdate()->findOrFail($auction->id);
            $this->requireScheduled($record);
            $record->forceFill(['status' => 'cancelled'])->save();
        });

        return response()->json(['message' => 'Auction cancelled.']);
    }

    public function relist(Request $request, Auction $auction): JsonResponse
    {
        $fields = $request->validate(['hours' => ['required', 'integer', 'between:1,720']]);

        $new = DB::transaction(function () use ($auction, $fields) {
            $record = Auction::query()->lockForUpdate()->findOrFail($auction->id);
            $product = $record->product()->lockForUpdate()->firstOrFail();
            if (! $this->canRelist($record, $product)) {
                throw ValidationException::withMessages(['auction' => 'Only the latest eligible closed auction can be relisted.']);
            }

            $starts = now();
            $new = $product->auctions()->make()->forceFill([
                'starting_price' => $record->starting_price,
                'min_increment' => $record->min_increment,
                'starts_at' => $starts,
                'ends_at' => $starts->copy()->addHours((int) $fields['hours']),
                'status' => 'open',
            ]);
            $new->save();

            return $new;
        }, 3);

        return response()->json(['data' => ['id' => $new->id]], 201);
    }

    private function canChangeSchedule(Auction $auction): bool
    {
        return $auction->status === 'open' && Carbon::parse($auction->starts_at)->isFuture()
            && ! $auction->bids()->exists();
    }

    private function requireScheduled(Auction $auction): void
    {
        if (! $this->canChangeSchedule($auction)) {
            throw ValidationException::withMessages(['auction' => 'Only scheduled auctions without bids can be rescheduled or cancelled.']);
        }
    }

    private function canRelist(Auction $auction, Product $product): bool
    {
        return $auction->status === 'closed'
            && (($auction->winning_bid_id === null && ! $auction->bids()->exists()) || $auction->payment_expired_at !== null)
            && ! $product->auctions()->where('id', '>', $auction->id)->exists()
            && $this->eligibleProducts()->whereKey($product->id)->exists();
    }

    private function eligibleProducts(): Builder
    {
        return Product::query()->eligibleForAuction();
    }
}
