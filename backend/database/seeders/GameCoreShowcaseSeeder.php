<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Faker\Factory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class GameCoreShowcaseSeeder extends Seeder
{
    public function run(): void
    {
        $fake = Factory::create('en_US');
        $fake->seed(12122026);

        DB::transaction(function () use ($fake) {
            $this->product('PULSE-75', 'Accessories', 'GameCore', 'GameCore Pulse 75', 'PC',
                'Compact 75% mechanical keyboard with a USB-C connection and lavender accent keys.',
                'showcase-pulse-75.jpg', 54.90, $fake->numberBetween(8, 18), salePrice: 47.90);
            $this->product('RELAY-DOCK', 'Accessories', 'GameCore', 'GameCore Relay Handheld Dock', 'Handheld',
                'Compact USB-C docking cradle for compatible handhelds with DisplayPort Alt Mode. Includes a USB-C cable.',
                'showcase-relay-dock.jpg', 29.90, $fake->numberBetween(8, 18));
            $this->product('SIGNAL-RIFT', 'Games', 'GameCore', 'Signal Rift', 'PC',
                'Atmospheric sci-fi puzzle adventure. Tune radio frequencies to uncover clues in an abandoned listening station.',
                'showcase-signal-rift.jpg', 17.90, $fake->numberBetween(10, 24), salePrice: 14.90);

            $lots = [
                ['DECK', 'Consoles', 'Valve', 'Steam Deck — Used', 'PC',
                    'Handheld console with its charger. Light scuffs on the rear shell.', 'catalog-deck.png', 145, 5, 27, 'used', 2],
                ['SWITCH', 'Consoles', 'Nintendo', 'Nintendo Switch — Dock and Joy-Con Bundle', 'Nintendo Switch',
                    'Used Nintendo Switch with the dock and blue and red Joy-Con controllers. Light marks on the dock.',
                    'catalog-switch.jpg', 85, 3, 54, 'used', 3],
                ['3DS', 'Consoles', 'Nintendo', 'Nintendo 3DS — Used', 'Nintendo 3DS',
                    'Dual-screen handheld with its stylus. Light marks on the outer shell.',
                    'catalog-3ds.png', 42, 2, 32, 'used', 0],
                ['PS4', 'Consoles', 'Sony', 'PlayStation 4 — Used', 'PS4',
                    'Used console and power cable. Light cosmetic wear on the top panel.',
                    'catalog-ps4.jpg', 55, 3, 76, 'used', 0],
                ['GCPAD', 'Accessories', 'Nintendo', 'Nintendo GameCube Controller — Silver', 'GameCube',
                    'Wired silver controller with a responsive stick. Minor wear around the face buttons.',
                    'catalog-gcpad.jpg', 12, 1, 9, 'used', 2],
                ['XBOXPAD', 'Accessories', 'Microsoft', 'Xbox One Wireless Controller — New', 'Xbox',
                    'Black Xbox One wireless controller in new condition.',
                    'catalog-xboxpad.jpg', 22, 2, 44, 'new', 0],
                ['SWITCHPRO', 'Accessories', 'Nintendo', 'Nintendo Switch Pro Controller — Used', 'Nintendo Switch',
                    'Black wireless controller with minor marks on the grips. USB-C charging cable included.',
                    'catalog-switchpro.jpg', 19, 1, 63, 'used', 0],
            ];

            $now = now()->toImmutable();
            foreach ($lots as [$code, $category, $brand, $name, $platform, $description, $image, $price, $increment, $hours, $condition, $bidCount]) {
                $product = $this->product('AUCTION-'.$code, $category, $brand, $name, $platform,
                    $description, $image, $price, 0, $condition);

                $product = Product::query()->lockForUpdate()->findOrFail($product->id);
                if ($product->auctions()->exists()) {
                    continue;
                }

                $auction = $product->auctions()->make()->forceFill([
                    'starting_price' => $price,
                    'min_increment' => $increment,
                    'starts_at' => $now->subHours(3),
                    'ends_at' => $now->addHours($hours),
                    'status' => 'open',
                ]);
                $auction->save();
                for ($bidIndex = 0; $bidIndex < $bidCount; $bidIndex++) {
                    $this->addBid($auction, $fake, $bidIndex, $price + $increment * $bidIndex,
                        $now->subMinutes(120 - 25 * $bidIndex));
                }
            }
        }, 3);
    }

    private function product(
        string $code,
        string $categoryName,
        string $brandName,
        string $name,
        string $platform,
        string $description,
        string $image,
        float $price,
        int $stock,
        string $condition = 'new',
        ?float $salePrice = null,
    ): Product {
        $path = 'assets/'.$image;
        if (! is_file(public_path($path))) {
            throw new RuntimeException('Missing showcase image: '.$path);
        }

        $category = Category::query()->firstOrCreate(['name' => $categoryName], ['is_active' => true]);
        $brand = Brand::query()->firstOrCreate(['name' => $brandName]);
        $product = Product::query()->firstOrCreate(['sku' => 'GC-SHOWCASE-'.$code], [
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'brand' => $brand->name,
            'name' => $name,
            'platform' => $platform,
            'description' => $description,
            'price' => $price,
            'sale_price' => $salePrice,
            'stock' => $stock,
            'condition' => $condition,
            'is_active' => true,
        ]);
        $product->images()->firstOrCreate(['is_primary' => true], ['image_path' => $path, 'sort_order' => 0]);

        return $product;
    }

    private function addBid(\App\Models\Auction $auction, \Faker\Generator $fake, int $index, int $amount, \DateTimeInterface $at): void
    {
        $user = User::query()->firstOrCreate(['email' => 'gamecore-showcase-bidder-'.($index + 1).'@example.test'], [
            'name' => $fake->name(),
            'password' => Str::random(40),
            'role' => 'user',
            'is_active' => true,
        ]);

        $auction->bids()->make()->forceFill([
            'user_id' => $user->id,
            'amount' => $amount,
            'created_at' => $at,
        ])->save();
    }
}
