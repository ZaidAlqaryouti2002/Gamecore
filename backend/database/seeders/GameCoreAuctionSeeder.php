<?php

namespace Database\Seeders;

use App\Models\Auction;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class GameCoreAuctionSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            $category = Category::query()->firstOrCreate(['name' => 'Gaming Devices']);
            $product = Product::query()->firstOrCreate(['sku' => 'GC-DEMO-AUCTION-PS5'], [
                'category_id' => $category->id,
                'name' => 'PlayStation 5 Slim — Used',
                'description' => 'Demo auction for a used console with one controller.',
                'platform' => 'PS5',
                'condition' => 'used',
                'price' => '250.00',
                'stock' => 0,
                'is_active' => true,
            ]);
            $product->images()->firstOrCreate(['is_primary' => true], [
                'image_path' => 'assets/demo-ps5.png',
                'sort_order' => 0,
            ]);
            Auction::query()->firstOrCreate(['product_id' => $product->id], [
                'starting_price' => '180.00',
                'min_increment' => '5.00',
                'starts_at' => now(),
                'ends_at' => now()->addDays(3),
                'status' => 'open',
            ]);
        });
    }
}
