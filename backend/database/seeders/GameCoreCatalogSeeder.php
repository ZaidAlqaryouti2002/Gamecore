<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class GameCoreCatalogSeeder extends Seeder
{
    public function run(): void
    {
        $catalog = [
            ['Games', 'Rockstar Games', 'GC-SHOWCASE-GTA-VI', 'Grand Theft Auto VI', 'Explore Vice City and the state of Leonida.', 'PS5', '54.90', null, 0, 'demo-gta-vi.jpg'],
            ['Consoles', 'Sony', 'GC-SHOWCASE-PS5', 'PlayStation 5 Slim', 'A compact PlayStation 5 console for PS5 games.', 'PS5', '399.00', '379.00', 8, 'demo-ps5.png'],
            ['Accessories', 'GameCore', 'GC-SHOWCASE-HEADSET', 'Wireless Gaming Headset', 'A wireless headset for gaming and voice chat.', 'Multi-platform', '49.90', '44.90', 12, 'demo-headset.png'],
        ];

        DB::transaction(function () use ($catalog) {
            foreach ($catalog as [$categoryName, $brandName, $sku, $name, $description, $platform, $price, $salePrice, $stock, $image]) {
                $category = Category::query()->firstOrCreate(['name' => $categoryName], [
                    'slug' => strtolower($categoryName),
                    'description' => 'Browse '.strtolower($categoryName).' in the GameCore catalog.',
                    'is_active' => true,
                ]);
                $brand = Brand::query()->firstOrCreate(['name' => $brandName]);

                $product = Product::query()->firstOrCreate(['sku' => $sku], [
                    'category_id' => $category->id,
                    'brand_id' => $brand->id,
                    'brand' => $brand->name,
                    'name' => $name,
                    'description' => $description,
                    'platform' => $platform,
                    'price' => $price,
                    'sale_price' => $salePrice,
                    'stock' => $stock,
                    'condition' => 'new',
                    'is_active' => true,
                ]);

                $product->images()->firstOrCreate(['is_primary' => true], [
                    'image_path' => 'assets/'.$image,
                    'sort_order' => 0,
                ]);
            }
        }, 3);
    }
}
