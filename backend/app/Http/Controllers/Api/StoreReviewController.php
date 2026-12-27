<?php

namespace App\Http\Controllers\Api;

use App\Models\Product;
use App\Models\Review;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class StoreReviewController
{
    public function index(Request $request, Product $product): JsonResponse
    {
        $this->ensureAvailable($product);
        $customer = $request->user('customer');
        $status = $customer?->role === 'user' && $customer->is_active
            ? $this->reviewStatus($customer, $product)
            : 'guest';
        $reviews = $product->reviews()->where('is_visible', true)->with('user:id,name')
            ->latest('id')->limit(10)->get()->map(fn (Review $review) => [
                'id' => $review->id,
                'rating' => (int) $review->rating,
                'comment' => $review->comment,
                'reviewer' => Str::before(trim($review->user?->name ?? ''), ' ') ?: 'GameCore customer',
                'created_at' => $review->created_at,
            ]);

        return response()->json(['data' => ['reviews' => $reviews, 'status' => $status]])
            ->header('Cache-Control', 'private, no-store');
    }

    public function store(Request $request, Product $product): JsonResponse
    {
        $this->ensureAvailable($product);
        $fields = $request->validate([
            'rating' => ['required', 'integer', 'between:1,5'],
            'comment' => ['required', 'string', 'max:1000'],
        ]);

        DB::transaction(function () use ($request, $product, $fields) {
            // Serialize submissions by the same customer, including requests from different tabs.
            $customer = User::query()->lockForUpdate()->findOrFail($request->user('customer')->id);
            abort_unless($customer->role === 'user' && $customer->is_active, 403);
            $status = $this->reviewStatus($customer, $product);
            abort_if($status === 'ineligible', 403, 'You can review this product after your order is delivered.');
            if ($status === 'submitted') {
                throw ValidationException::withMessages(['review' => 'You have already reviewed this product.']);
            }

            $product->reviews()->make()->forceFill($fields + [
                'user_id' => $customer->id,
                'is_visible' => false,
            ])->save();
        }, 3);

        return response()->json(['data' => ['status' => 'submitted']], 201);
    }

    private function reviewStatus(User $customer, Product $product): string
    {
        $delivered = $customer->orders()->where('status', 'delivered')
            ->whereNotIn('payment_status', ['failed', 'refunded'])
            ->where(fn ($order) => $order->where('payment_method', 'cod')->orWhere('payment_status', 'paid'))
            ->whereHas('items', fn ($items) => $items->where('product_id', $product->id))->exists();
        if (! $delivered) {
            return 'ineligible';
        }

        return $product->reviews()->where('user_id', $customer->id)->exists() ? 'submitted' : 'eligible';
    }

    private function ensureAvailable(Product $product): void
    {
        abort_unless($product->is_active && ! $product->auction_only
            && $product->category()->where('is_active', true)->exists(), 404);
    }
}
