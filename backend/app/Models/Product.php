<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    use HasFactory;

    protected $hidden = ['cost_price'];

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function images(): HasMany
    {
        return $this->hasMany(Image::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }

    public function wishlistItems(): HasMany
    {
        return $this->hasMany(WishlistItem::class);
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function brandRecord(): BelongsTo
    {
        return $this->belongsTo(Brand::class, 'brand_id');
    }

    public function cartItems(): HasMany
    {
        return $this->hasMany(CartItem::class);
    }

    public function scopeEligibleForAuction(Builder $query): Builder
    {
        return $query->where('is_active', true)->where('condition', 'used')
            ->whereDoesntHave('auctions', fn (Builder $auction) => $auction->blocksStorePurchase())
            ->whereDoesntHave('auctions.order', fn (Builder $order) => $order->whereIn('payment_status', ['paid', 'refunded']));
    }

    public function auctions(): HasMany
    {
        return $this->hasMany(Auction::class);
    }
}
