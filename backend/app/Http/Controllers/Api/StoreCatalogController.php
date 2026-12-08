<?php

namespace App\Http\Controllers\Api;

use App\Models\Product;
use Illuminate\Http\JsonResponse;

class StoreCatalogController
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => Product::query()
            ->where('is_active', true)
            ->whereHas('category', fn ($query) => $query->where('is_active', true))
            ->whereDoesntHave('auctions', fn ($query) => $query->where('status', 'open'))
            ->with(['category', 'brandRecord', 'images' => fn ($query) => $query->where('is_primary', true)])
            ->orderBy('id')->get()->map(fn (Product $product) => [
                'id' => $product->id,
                'name' => $product->name,
                'category' => $product->category->slug,
                'brand' => $product->brandRecord?->name ?? $product->brand,
                'platform' => $product->platform,
                'price' => $product->sale_price ?? $product->price,
                'originalPrice' => $product->price,
                'stock' => $product->stock,
                'condition' => $product->condition,
                'description' => $product->description,
                'image' => ($image = $product->images->first()) ? asset($image->image_path) : null,
            ])]);
    }
}
