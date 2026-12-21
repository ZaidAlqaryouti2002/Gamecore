<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('auctions:settle', function (\App\Services\AuctionPayments $payments) {
    \App\Models\Auction::query()->where('ends_at', '<=', now())
        ->where(fn ($query) => $query->where('status', 'open')->orWhere(fn ($closed) => $closed
            ->where('status', 'closed')->whereNull('winning_bid_id')->whereHas('bids')))
        ->eachById(fn ($auction) => $payments->finalize($auction));

    $failed = false;
    \App\Models\Auction::query()->where('status', 'closed')->whereNull('payment_expired_at')
        ->where('payment_due_at', '<=', now())
        ->whereDoesntHave('order', fn ($order) => $order->where('payment_status', 'paid'))
        ->eachById(function ($auction) use ($payments, &$failed) {
            try {
                $payments->expire($auction);
            } catch (\Throwable $error) {
                $failed = true;
                $this->error('Auction #'.$auction->id.' could not settle. It will be retried.');
                report($error);
            }
        });

    return $failed ? 1 : 0;
})->purpose('Close ended auctions and expire unpaid reservations');

\Illuminate\Support\Facades\Schedule::command('auctions:settle')->everyMinute()->withoutOverlapping();

Artisan::command('auctions:relist {auction} {--hours=72}', function () {
    $duration = filter_var($this->option('hours'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 720]]);
    if ($duration === false) {
        $this->error('Duration must be between 1 and 720 hours.');

        return 1;
    }

    $newId = \Illuminate\Support\Facades\DB::transaction(function () use ($duration) {
        $original = \App\Models\Auction::query()->lockForUpdate()->findOrFail($this->argument('auction'));
        $product = $original->product()->lockForUpdate()->firstOrFail();
        $canRelist = $original->status === 'closed'
            && (($original->winning_bid_id === null && ! $original->bids()->exists()) || $original->payment_expired_at !== null)
            && \App\Models\Product::query()->eligibleForAuction()->whereKey($product->id)->exists()
            && ! $product->auctions()->where('id', '>', $original->id)->exists();
        if (! $canRelist) {
            return null;
        }

        $auction = $product->auctions()->make()->forceFill([
            'starting_price' => $original->starting_price,
            'min_increment' => $original->min_increment,
            'starts_at' => now(),
            'ends_at' => now()->addHours($duration),
            'status' => 'open',
        ]);
        $auction->save();

        return $auction->id;
    });

    if ($newId === null) {
        $this->error('Only the latest closed auction without a paid or reserved winner can be relisted.');

        return 1;
    }

    $this->info('Created auction #'.$newId.'.');

    return 0;
})->purpose('Relist an unpaid or no-bid auction');
