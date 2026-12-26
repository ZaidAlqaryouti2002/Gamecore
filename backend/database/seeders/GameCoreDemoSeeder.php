<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\Review;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class GameCoreDemoSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            $catalog = [
                'Games' => [
                    ['GC-DEMO-101', 'Neon Circuit', 'A fast-paced arcade racing game.', 'PC', '29.90'],
                    ['GC-DEMO-102', 'Orbital Quest', 'A story-driven space adventure.', 'PS5', '44.90'],
                ],
                'Gaming Devices' => [
                    ['GC-DEMO-201', 'Arcade Pocket', 'A compact handheld console for retro games.', 'Handheld', '89.00'],
                    ['GC-DEMO-202', 'Arcade Station', 'A home console for local multiplayer.', 'Console', '179.00'],
                ],
                'Accessories' => [
                    ['GC-DEMO-301', 'Pulse Wireless Controller', 'A wireless controller with adjustable triggers.', 'PC', '35.00'],
                    ['GC-DEMO-302', 'Signal Gaming Headset', 'A wired headset with a detachable microphone.', 'Multi-platform', '39.50'],
                ],
            ];

            $products = [];
            foreach ($catalog as $categoryName => $items) {
                $category = Category::firstOrCreate(
                    ['name' => $categoryName],
                    [
                        'slug' => Str::slug($categoryName),
                        'description' => 'Browse '.strtolower($categoryName).' in the GameCore catalog.',
                    ],
                );

                foreach ($items as [$sku, $name, $description, $platform, $price]) {
                    $products[] = Product::firstOrCreate(
                        ['sku' => $sku],
                        Product::factory()->raw([
                            'category_id' => $category->id,
                            'name' => $name,
                            'sku' => $sku,
                            'description' => $description,
                            'platform' => $platform,
                            'price' => $price,
                        ]),
                    );
                }
            }

            $customers = ['Demo Player One', 'Demo Player Two', 'Demo Player Three', 'Demo Player Four'];
            foreach ($customers as $index => $name) {
                $email = 'gamecore-demo-'.($index + 1).'@example.test';
                $customer = User::firstOrCreate(['email' => $email], User::factory()->raw([
                    'name' => $name,
                    'email' => $email,
                    'password' => fake()->password(24, 32),
                    'remember_token' => null,
                    'role' => 'user',
                    'is_active' => true,
                ]));

                $product = $products[$index];
                $status = ['delivered', 'delivered', 'processing', 'pending'][$index];
                $notes = '[GameCore demo order '.($index + 1).']';

                if (! Order::query()->whereBelongsTo($customer)->where('notes', $notes)->exists()) {
                    $product = Product::query()->lockForUpdate()->findOrFail($product->id);
                    if ($product->stock > 0) {
                        $price = $product->sale_price ?? $product->price;
                        $createdAt = now()->subDays(4 - $index);
                        $order = Order::create([
                            'user_id' => $customer->id,
                            'recipient_name' => $customer->name,
                            'phone' => '0790000000',
                            'city' => 'Amman',
                            'shipping_address' => 'GameCore demo address',
                            'subtotal' => $price,
                            'shipping_fee' => 3,
                            'total' => round((float) $price + 3, 2),
                            'payment_method' => 'cod',
                            'payment_status' => $status === 'delivered' ? 'paid' : 'pending',
                            'status' => $status,
                            'notes' => $notes,
                            'created_at' => $createdAt,
                            'updated_at' => $createdAt,
                        ]);
                        $order->items()->create([
                            'product_id' => $product->id,
                            'product_name' => $product->name,
                            'unit_price' => $price,
                            'quantity' => 1,
                        ]);
                        $product->decrement('stock');
                    }
                }

                if ($status === 'delivered') {
                    Review::firstOrCreate(
                        ['user_id' => $customer->id, 'product_id' => $product->id],
                        ['rating' => 5 - $index, 'comment' => 'GameCore demo review.', 'is_visible' => true],
                    );
                }
            }
        }, 3);
    }
}
