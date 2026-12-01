<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\View\View;

class RecordController extends Controller
{
    public function __invoke(string $resource, int $id): View
    {
        [$title, $subtitle, $facts] = match ($resource) {
            'orders' => $this->order(Order::with('items')->findOrFail($id)),
            'users' => $this->user(User::where('role', 'user')->findOrFail($id)),
            'products' => $this->product(Product::with('category')->findOrFail($id)),
        };

        return view('admin.resources.show', compact('title', 'subtitle', 'facts', 'resource'));
    }

    private function order(Order $order): array
    {
        return ['Order #GC-'.$order->id, 'Delivery, payment and order items.', [
            'Recipient' => $order->recipient_name, 'Phone' => $order->phone,
            'City' => $order->city, 'Shipping address' => $order->shipping_address,
            'Status' => ucfirst($order->status), 'Payment method' => strtoupper($order->payment_method),
            'Payment status' => ucfirst($order->payment_status),
            'Total' => number_format($order->total, 2).' JOD', 'Notes' => $order->notes,
            'Order items' => $order->items->map(fn ($item) => $item->product_name.' × '.$item->quantity.' · '.number_format($item->unit_price, 2).' JOD each')->all(),
        ]];
    }

    private function user(User $user): array
    {
        return [$user->name, 'Customer contact and account access.', [
            'Email' => $user->email, 'Phone' => $user->phone,
            'Status' => $user->is_active ? 'Active' : 'Inactive',
            'Last updated' => $user->updated_at?->format('d M Y'),
        ]];
    }

    private function product(Product $product): array
    {
        return [$product->name, 'Catalog, pricing and inventory.', [
            'SKU' => $product->sku, 'Category' => $product->category?->name,
            'Brand' => $product->brand, 'Platform' => $product->platform,
            'Price' => number_format($product->price, 2).' JOD',
            'Sale price' => $product->sale_price !== null ? number_format($product->sale_price, 2).' JOD' : null,
            'Stock' => $product->stock, 'Status' => $product->is_active ? 'Active' : 'Hidden',
            'Description' => $product->description,
        ]];
    }
}
