<?php

use App\Http\Controllers\Api\AdminAuctionController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\RequireStoreCustomer;
use App\Http\Controllers\Api\StoreAccountController;
use App\Http\Controllers\Api\StoreAuctionController;
use App\Http\Controllers\Api\StoreCartController;
use App\Http\Controllers\Api\StoreCatalogController;
use App\Http\Controllers\Api\StoreReviewController;
use App\Models\Brand;
use App\Http\Controllers\Auth\CustomerAuthController;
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
    Route::get('profile/photo', [\App\Http\Controllers\Admin\ProfileController::class, 'photo']);
    Route::patch('profile', \App\Http\Controllers\Admin\ProfileController::class);
    Route::post('logout', [\App\Http\Controllers\Auth\AuthenticatedSessionController::class, 'destroy']);
    Route::get('dashboard', \App\Http\Controllers\Admin\DashboardController::class);
    Route::get('brands', fn () => response()->json(['data' => Brand::query()->orderBy('name')->get(['id', 'name'])]));
    Route::apiResource('categories', CategoryController::class);
    Route::post('products/generate-description', \App\Http\Controllers\Api\ProductDescriptionController::class);
    Route::get('products/insights', \App\Http\Controllers\Api\ProductInsightsController::class);
    Route::post('products/insights/summary', [ \App\Http\Controllers\Api\ProductInsightsController::class, 'summarize'])->middleware('throttle:6,1');
    Route::apiResource('products', ProductController::class);
    Route::get('auctions/products', [AdminAuctionController::class, 'products']);
    Route::get('auctions', [AdminAuctionController::class, 'index']);
    Route::post('auctions', [AdminAuctionController::class, 'store']);
    Route::get('auctions/{auction}', [AdminAuctionController::class, 'show'])->whereNumber('auction');
    Route::get('auctions/{auction}/bids', [AdminAuctionController::class, 'bids'])->whereNumber('auction');
    Route::patch('auctions/{auction}/schedule', [AdminAuctionController::class, 'reschedule'])->whereNumber('auction');
    Route::post('auctions/{auction}/cancel', [AdminAuctionController::class, 'cancel'])->whereNumber('auction');
    Route::post('auctions/{auction}/relist', [AdminAuctionController::class, 'relist'])->whereNumber('auction');
    Route::apiResource('users', CustomerController::class);
    Route::apiResource('orders', OrderController::class);
    Route::apiResource('reviews', ReviewController::class);

    Route::get('/lookups', function (\Illuminate\Http\Request $request) {
        return response()->json([
            'users' => User::query()->where('role', 'user')->orderBy('name')->get(['id', 'name']),
            'products' => $request->query('include') === 'users' ? [] : Product::query()->orderBy('name')->get(['id', 'name']),
        ]);
    });

    Route::get('/lookups/{type}', function (\Illuminate\Http\Request $request, string $type) {
        $search = $request->validate(['search' => ['nullable', 'string', 'max:100']])['search'] ?? null;
        if ($type === 'customers') {
            $query = User::query()->where('role', 'user');
            $detail = 'email';
        } else {
            $query = Product::query();
            $detail = 'sku';
            if ($type === 'order-products') {
                $query->where('is_active', true)->where('auction_only', false)->where('stock', '>', 0)
                    ->whereDoesntHave('auctions', fn ($auctions) => $auctions->blocksStorePurchase());
            }
        }

        if ($search !== null && $search !== '') {
            $query->where(fn ($matches) => $matches->where('name', 'like', '%'.$search.'%')
                ->orWhere($detail, 'like', '%'.$search.'%'));
        }

        return response()->json($query->orderBy('name')->orderBy('id')->paginate(8, ['id', 'name', $detail]));
    })->whereIn('type', ['customers', 'order-products', 'review-products']);
});

Route::get('product-media/{file}', \App\Http\Controllers\Api\ProductMediaController::class)
    ->middleware('web')->where('file', '[A-Za-z0-9]{40}\.(?:jpg|jpeg|png|webp)');

Route::get('auctions', [StoreAuctionController::class, 'index']);
Route::prefix('store')->group(function () {
    Route::post('stripe/webhook', \App\Http\Controllers\Api\StripeCheckoutWebhook::class);
    Route::get('products', [StoreCatalogController::class, 'index']);

    Route::middleware('web')->group(function () {
        Route::post('setup-help', [StoreCatalogController::class, 'setupHelp'])->middleware('throttle:6,1,store-setup');
        Route::post('product-matches', [StoreCatalogController::class, 'matchProducts'])->middleware('throttle:6,1,store-matches');
        Route::post('product-comparison', [StoreCatalogController::class, 'compareProducts'])->middleware('throttle:6,1,store-comparison');
        Route::post('login', [CustomerAuthController::class, 'login'])->middleware(['guest:customer', 'throttle:5,1'])->name('store.auth.login');
        Route::post('register', [CustomerAuthController::class, 'register'])->middleware(['guest:customer', 'throttle:5,1'])->name('store.auth.register');
        Route::post('logout', [CustomerAuthController::class, 'logout'])->middleware('auth:customer')->name('store.auth.logout');
        Route::get('cart', [StoreCartController::class, 'show']);
        Route::put('cart/{product}', [StoreCartController::class, 'update'])->block();
        Route::get('session', [StoreAccountController::class, 'session']);
        Route::get('products/{product}/reviews', [StoreReviewController::class, 'index']);
        Route::get('auth/google', [\App\Http\Controllers\Auth\StoreGoogleController::class, 'redirect'])
            ->middleware('throttle:20,1');
        Route::get('auctions/{auction}', [StoreAuctionController::class, 'show']);

        Route::middleware(['auth:customer', RequireStoreCustomer::class])->group(function () {
            Route::get('profile/photo', [StoreAccountController::class, 'photo']);
            Route::patch('profile', [StoreAccountController::class, 'update']);
            Route::post('cart/claim', [StoreCartController::class, 'claim'])->block();
            Route::post('checkout', [StoreCartController::class, 'checkout']);
            Route::post('checkout/confirm', [StoreCartController::class, 'confirmCheckout'])->middleware('throttle:20,1');
            Route::get('bids', [StoreAuctionController::class, 'myBids']);
            Route::post('auctions/{auction}/checkout', [StoreAuctionController::class, 'checkout'])->middleware('throttle:10,1');
            Route::get('orders', [StoreCartController::class, 'orders']);
            Route::post('products/{product}/reviews', [StoreReviewController::class, 'store'])->middleware('throttle:10,1,store-reviews');
            Route::post('auctions/{auction}/bids', [StoreAuctionController::class, 'bid'])->middleware('throttle:30,1');
        });
    });
});
