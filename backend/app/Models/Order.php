<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    protected static function booted(): void
    {
        static::created(fn (Order $order) => $order->recordStatus(null));

        static::updated(function (Order $order) {
            if ($order->wasChanged('status')) {
                $order->recordStatus($order->getOriginal('status'));
            }
        });
    }

    private function recordStatus(?string $previous): void
    {
        $this->statusHistory()->make()->forceFill([
            'previous_status' => $previous,
            'status' => $this->status ?? 'pending',
        ])->save();
    }

    public function statusHistory(): HasMany
    {
        return $this->hasMany(OrderStatusChange::class)->orderBy('id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Product::class, 'order_items')
            ->withPivot('product_name', 'unit_price', 'quantity');
    }
}
