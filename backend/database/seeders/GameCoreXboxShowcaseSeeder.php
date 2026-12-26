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

            $lots = [
                ['XSX-DISC', 'Microsoft', 'Xbox Series X 1TB Disc Edition — Used', 'Xbox Series X',
                    'Carbon Black console with one controller, an HDMI cable and a power cable. Light wear near the base. Photos show the model.',
                    'catalog-xsx.png', '240.00', '5.00'],
                ['SWITCH-OLED', 'Nintendo', 'Nintendo Switch OLED White Bundle — Used', 'Nintendo Switch, Handheld',
                    'Includes two white Joy-Con controllers, a dock and an AC adapter. Small cosmetic marks on the dock. Photos show the model.',
                    'catalog-oled.jpg', '110.00', '3.00'],
                ['PS4-BUNDLE', 'Sony', 'PlayStation 4 with DualShock 4 — Used', 'PS4',
                    'Original PS4 with one DualShock 4 controller, an HDMI cable and a power cable. Light scratches on the top panel. Photos show the model.',
                    'catalog-ps4.jpg', '75.00', '2.00'],
            ];

            $startsAt = now()->toImmutable();
            foreach ($lots as [$code, $brandName, $name, $platform, $description, $image, $price, $increment]) {
                $brand = Brand::query()->firstOrCreate(['name' => $brandName]);
                $product = $this->product('GC-AUCTION-48H-'.$code, $devices, $brand, $image, [
                    'name' => $name,
                    'platform' => $platform,
                    'description' => $description,
                    'price' => $price,
                    'stock' => 1,
                    'condition' => 'used',
                    'auction_only' => true,
                ]);

                // Keep the original schedule and bid history when running the seeder again.
                $product = Product::query()->lockForUpdate()->findOrFail($product->id);
                if ($product->auctions()->exists()) {
                    continue;
                }

                $product->auctions()->make()->forceFill([
                    'starting_price' => $price,
                    'min_increment' => $increment,
                    'starts_at' => $startsAt,
                    'ends_at' => $startsAt->addHours(48),
                    'status' => 'open',
                ])->save();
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
