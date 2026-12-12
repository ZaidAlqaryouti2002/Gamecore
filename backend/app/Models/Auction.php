<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Auction extends Model
{
    protected function casts(): array
    {
        return ['payment_due_at' => 'datetime', 'payment_expired_at' => 'datetime'];
    }

    public function winningBid(): BelongsTo
    {
        return $this->belongsTo(Bid::class, 'winning_bid_id');
    }

    public function order(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(Order::class);
    }

    public function scopeBlocksStorePurchase(\Illuminate\Database\Eloquent\Builder $query): void
    {
        $query->where(function ($query) {
            $query->where('status', 'open')->orWhere(function ($query) {
                $query->where('status', 'closed')->whereNotNull('winning_bid_id')->whereNull('payment_expired_at')
                    ->whereDoesntHave('order', fn ($order) => $order->where('payment_status', 'paid'));
            });
        });
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function bids(): HasMany
    {
        return $this->hasMany(Bid::class);
    }
}
