<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class GameCoreXboxShowcaseSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            $devices = Category::query()->firstOrCreate(['name' => 'Gaming Devices'], ['is_active' => true]);
            $accessories = Category::query()->firstOrCreate(['name' => 'Accessories'], ['is_active' => true]);
            $microsoft = Brand::query()->firstOrCreate(['name' => 'Microsoft']);

            // Replace the original generated demo price only if it has not been edited.
            Product::query()->where('sku', 'GC-CATALOG-XSX')->where('condition', 'new')
                ->where('price', '118.90')->where('sale_price', '101.07')
                ->update(['price' => '600.00', 'sale_price' => null]);

            $catalog = [
                ['XSX-DIGITAL', $devices, 'Xbox Series X 1TB Digital Edition — Robot White', 'Xbox Series X',
                    'All-digital Xbox Series X with a 1 TB SSD and one matching Xbox Wireless Controller. This model has no disc drive.',
                    'catalog-xsx-digital.png', '550.00', 5],
                ['XBOX-SHOCK-BLUE', $accessories, 'Xbox Wireless Controller — Shock Blue', 'Xbox Series X, Xbox Series S, Xbox One, PC',
                    'Blue wireless controller with textured grips, a hybrid D-pad, a dedicated Share button and a 3.5 mm headset jack.',
                    'catalog-xbox-shock-blue.jpg', '50.00', 12],
                ['XBOX-WIRELESS-HEADSET', $accessories, 'Xbox Wireless Headset — Carbon Black', 'Xbox Series X, Xbox Series S, Xbox One, PC',
                    'Pairs directly with compatible Xbox consoles. Earcup dials adjust volume and game/chat balance, and Bluetooth supports compatible PCs and phones.',
                    'catalog-xbox-wireless-headset.webp', '135.00', 6],
                ['XBOX-PLAY-CHARGE', $accessories, 'Xbox Rechargeable Battery + USB-C Cable', 'Xbox Series X, Xbox Series S',
                    'Rechargeable battery pack and USB-C cable for Xbox Wireless Controllers with a USB-C port. Charge while you play.',
                    'catalog-xbox-play-charge.jpg', '20.00', 10],
            ];

            foreach ($catalog as [$code, $category, $name, $platform, $description, $image, $price, $stock]) {
                $this->product('GC-CATALOG-'.$code, $category, $microsoft, $image, [
                    'name' => $name,
                    'platform' => $platform,
                    'description' => $description,
                    'price' => $price,
                    'stock' => $stock,
                    'condition' => 'new',
                ]);
            }
        }, 3);
    }

    private function product(string $sku, Category $category, Brand $brand, string $image, array $attributes): Product
    {
        $path = 'assets/'.$image;
        if (! is_file(public_path($path))) {
            throw new RuntimeException('Missing catalog image: '.$path);
        }

        $product = Product::query()->firstOrCreate(['sku' => $sku], $attributes + [
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'brand' => $brand->name,
            'is_active' => true,
        ]);
        $product->images()->firstOrCreate(['is_primary' => true], ['image_path' => $path, 'sort_order' => 0]);

        return $product;
    }
}
