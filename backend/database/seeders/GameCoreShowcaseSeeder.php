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
                    'Handheld console with its charger. Light scuffs on the rear shell.', 'catalog-deck.png', 145, 5, 27, 2],
                ['SWITCH', 'Consoles', 'Nintendo', 'Nintendo Switch — Dock and Joy-Con Bundle', 'Nintendo Switch',
                    'Used Nintendo Switch with the dock and blue and red Joy-Con controllers. Light marks on the dock.',
                    'catalog-switch.jpg', 85, 3, 54, 3],
                ['3DS', 'Consoles', 'Nintendo', 'Nintendo 3DS — Used', 'Nintendo 3DS',
                    'Dual-screen handheld with its stylus. Light marks on the outer shell.',
                    'catalog-3ds.png', 42, 2, 32, 0],
                ['PS4', 'Consoles', 'Sony', 'PlayStation 4 — Used', 'PS4',
                    'Used console and power cable. Light cosmetic wear on the top panel.',
                    'catalog-ps4.jpg', 55, 3, 76, 0],
                ['GCPAD', 'Accessories', 'Nintendo', 'Nintendo GameCube Controller — Silver', 'GameCube',
                    'Wired silver controller with a responsive stick. Minor wear around the face buttons.',
                    'catalog-gcpad.jpg', 12, 1, 9, 2],
                ['XBOXPAD-USED', 'Accessories', 'Microsoft', 'Xbox One Wireless Controller', 'Xbox',
                    'Black gamepad with light wear on the grips. Battery cover included.',
                    'catalog-xboxpad.jpg', 14, 1, 60, 0],
                ['SWITCHPRO', 'Accessories', 'Nintendo', 'Nintendo Switch Pro Controller — Used', 'Nintendo Switch',
                    'Black wireless controller with minor marks on the grips. USB-C charging cable included.',
                    'catalog-switchpro.jpg', 19, 1, 63, 0],
                ['WII', 'Consoles', 'Nintendo', 'Nintendo Wii', 'Wii',
                    'White console with one Wii Remote and a sensor bar. Light marks on the shell.',
                    'catalog-wii.jpg', 34, 2, 36, 0],
                ['WIIU', 'Consoles', 'Nintendo', 'Nintendo Wii U with GamePad', 'Wii U',
                    'White console and touchscreen GamePad. The GamePad shell shows light wear.',
                    'catalog-wiiu.png', 58, 3, 72, 0],
                ['PS3SLIM', 'Consoles', 'Sony', 'PlayStation 3 Slim', 'PS3',
                    'Console with one DualShock 3 controller and a power cable. Minor marks on the top panel.',
                    'catalog-ps3slim.png', 48, 3, 96, 0],
                ['X360S', 'Consoles', 'Microsoft', 'Xbox 360 S', 'Xbox 360',
                    'Matte black console with one wireless controller and a power supply. Scuffs on one side.',
                    'catalog-x360s.jpg', 39, 2, 84, 0],
                ['GAMECUBE', 'Consoles', 'Nintendo', 'Nintendo GameCube', 'GameCube',
                    'Indigo console with a matching controller. Faint marks around the disc lid.',
                    'catalog-gamecube.jpg', 56, 3, 108, 0],
                ['XSX', 'Consoles', 'Microsoft', 'Xbox Series X', 'Xbox',
                    'Black disc-drive console. Includes the power cable. Light cosmetic wear near the base.',
                    'catalog-xsx.png', 169, 5, 120, 0],
                ['JOYCON', 'Accessories', 'Nintendo', 'Nintendo Joy-Con Pair', 'Nintendo Switch',
                    'Pair of detachable Joy-Con controllers. Small cosmetic marks around the buttons.',
                    'catalog-joycon.png', 18, 2, 48, 0],
                ['WIIPAD', 'Accessories', 'Nintendo', 'Nintendo Wii Remote', 'Wii',
                    'White motion controller with surface wear. Battery cover included.',
                    'catalog-wiipad.jpg', 8, 1, 39, 0],
                ['MOVE', 'Accessories', 'Sony', 'PlayStation Move Motion Controller', 'PlayStation',
                    'Single motion controller with light marks on the handle.',
                    'catalog-move.png', 10, 1, 52, 0],
                ['PULSE-75', 'Accessories', 'GameCore', 'GameCore Pulse 75', 'PC',
                    'Compact mechanical keyboard with light shine on the most-used keys. Includes its USB-C cable.',
                    'showcase-pulse-75.jpg', 23, 2, 65, 0],
                ['RELAY-DOCK', 'Accessories', 'GameCore', 'GameCore Relay Handheld Dock', 'Handheld',
                    'USB-C dock for compatible handhelds. Minor marks on the cradle.',
                    'showcase-relay-dock.jpg', 9, 1, 56, 0],
                ['CUPHEAD-SWITCH', 'Games', 'Studio MDHR', 'Cuphead — Physical Edition', 'Nintendo Switch',
                    'Used Nintendo Switch cartridge with its case. Light wear on the case.',
                    'catalog-cuphead.jpg', 12, 1, 68, 0],
                ['DEADCELLS-PS4', 'Games', 'Motion Twin', 'Dead Cells — Physical Edition', 'PS4',
                    'Used PlayStation 4 disc in its original case. Minor wear on the case artwork.',
                    'catalog-deadcells.jpg', 10, 1, 78, 0],
            ];

            $now = now()->toImmutable();
            foreach ($lots as [$code, $category, $brand, $name, $platform, $description, $image, $price, $increment, $hours, $bidCount]) {
                $product = $this->product('AUCTION-'.$code, $category, $brand, $name, $platform,
                    $description, $image, $price, 0, 'used');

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
