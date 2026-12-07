<?php

use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\ReviewController;
use App\Models\Auction;
use App\Models\Brand;
use App\Models\Product;
use App\Models\User;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')->middleware('web')->group(function () {
    Route::get('login/csrf-token', fn () => response()->json(['token' => csrf_token()])->header('Cache-Control', 'no-store'));
    Route::post('login', [\App\Http\Controllers\Auth\AuthenticatedSessionController::class, 'store'])
        ->middleware(['guest', 'throttle:5,1']);
});

Route::prefix('admin')->middleware(['web', 'auth', 'admin'])->group(function () {
    Route::get('csrf-token', fn () => response()->json(['token' => csrf_token()])->header('Cache-Control', 'no-store'));
    Route::get('profile', [\App\Http\Controllers\Admin\ProfileController::class, 'show']);
    Route::patch('profile', \App\Http\Controllers\Admin\ProfileController::class);
    Route::post('logout', [\App\Http\Controllers\Auth\AuthenticatedSessionController::class, 'destroy']);
    Route::get('dashboard', \App\Http\Controllers\Admin\DashboardController::class);
    Route::get('brands', fn () => response()->json(['data' => Brand::query()->orderBy('name')->get(['id', 'name'])]));
    Route::apiResource('categories', CategoryController::class);
    Route::post('products/generate-description', \App\Http\Controllers\Api\ProductDescriptionController::class);
    Route::get('products/insights', \App\Http\Controllers\Api\ProductInsightsController::class);
    Route::post('products/insights/summary', [ \App\Http\Controllers\Api\ProductInsightsController::class, 'summarize'])->middleware('throttle:6,1');
    Route::apiResource('products', ProductController::class);
    Route::apiResource('users', CustomerController::class);
    Route::apiResource('orders', OrderController::class);
    Route::apiResource('reviews', ReviewController::class);

    Route::get('/lookups', function () {
        return response()->json([
            'users' => User::query()->where('role', 'user')->orderBy('name')->get(['id', 'name']),
            'products' => Product::query()->orderBy('name')->get(['id', 'name']),
        ]);
    });
});

Route::get('auctions', function () {
    $now = now();

    return response()->json(['data' => Auction::query()
        ->where('status', 'open')
        ->where('starts_at', '<=', $now)
        ->where('ends_at', '>', $now)
        ->whereHas('product', fn ($query) => $query->where('is_active', true))
        ->with(['product.images' => fn ($query) => $query->where('is_primary', true)])
        ->withMax('bids', 'amount')
        ->orderBy('ends_at')
        ->get()
        ->map(fn (Auction $auction) => [
            'id' => $auction->id,
            'name' => $auction->product->name,
            'condition' => $auction->product->condition,
            'image' => ($image = $auction->product->images->first()) ? asset($image->image_path) : null,
            'starting_price' => $auction->starting_price,
            'highest_bid' => $auction->bids_max_amount,
            'ends_at' => \Illuminate\Support\Carbon::parse($auction->ends_at)->toIso8601String(),
        ])]);
});
