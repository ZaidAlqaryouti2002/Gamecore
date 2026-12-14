<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use Faker\Factory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class GameCoreExpandedCatalogSeeder extends Seeder
{
    public function run(): void
    {
        $catalog = [
            ['Gaming Devices', 'Sony', 'PS4', 'PlayStation 4', 'PS4', 'A home console for the PlayStation 4 library.'],
            ['Gaming Devices', 'Microsoft', 'XSX', 'Xbox Series X', 'Xbox', 'An Xbox home console with a disc drive.'],
            ['Gaming Devices', 'Nintendo', 'SWITCH', 'Nintendo Switch', 'Nintendo Switch', 'Play docked or take your games on the go.'],
            ['Gaming Devices', 'Valve', 'DECK', 'Steam Deck', 'Handheld', 'A handheld for compatible Steam games.'],
            ['Gaming Devices', 'Nintendo', 'WIIU', 'Nintendo Wii U', 'Wii U', 'A home console with a touchscreen GamePad.'],
            ['Gaming Devices', 'Nintendo', '3DS', 'Nintendo 3DS', 'Nintendo 3DS', 'A dual-screen handheld for Nintendo 3DS games.'],
            ['Games', 'Supergiant Games', 'HADES', 'Hades', 'PC', 'A roguelike dungeon crawler set in the Greek underworld.'],
            ['Games', 'Team Cherry', 'HOLLOW', 'Hollow Knight', 'PC', 'Explore a vast underground kingdom in this action adventure.'],
            ['Games', 'Extremely OK Games', 'CELESTE', 'Celeste', 'PC', 'A precision platformer about climbing a mountain.'],
            ['Games', 'Valve', 'PORTAL2', 'Portal 2', 'PC', 'Solve puzzles using a portal device in Aperture Science.'],
            ['Games', 'ConcernedApe', 'STARDEW', 'Stardew Valley', 'PC', 'Build a farm and get to know the town of Pelican Town.'],
            ['Games', 'CD Projekt Red', 'WITCHER3', 'The Witcher 3: Wild Hunt', 'PC', 'A story-driven open-world role-playing game.'],
            ['Accessories', 'Nintendo', 'JOYCON', 'Nintendo Joy-Con Pair', 'Nintendo Switch', 'Detachable left and right controllers for Nintendo Switch.'],
            ['Accessories', 'Microsoft', 'XBOXPAD', 'Xbox One Wireless Controller', 'Xbox', 'Wireless gamepad for Xbox One.'],
            ['Accessories', 'Nintendo', 'WIIPAD', 'Nintendo Wii Remote', 'Wii', 'A motion controller for Nintendo Wii.'],
            ['Accessories', 'Nintendo', 'SWITCHPRO', 'Nintendo Switch Pro Controller', 'Nintendo Switch', 'A full-size wireless controller for Nintendo Switch.'],
            ['Accessories', 'Sony', 'MOVE', 'PlayStation Move', 'PlayStation', 'A handheld PlayStation motion controller.'],
            ['Accessories', 'Nintendo', 'GCPAD', 'Nintendo GameCube Controller', 'GameCube', 'A wired controller for Nintendo GameCube.'],
            ['Gaming Devices', 'Nintendo', 'WII', 'Nintendo Wii', 'Wii', 'The original motion-control Wii console. Includes a Wii Remote.'],
            ['Gaming Devices', 'Sony', 'PS3SLIM', 'PlayStation 3 Slim', 'PS3', 'Slim PlayStation 3 console with a Blu-ray disc drive.'],
            ['Gaming Devices', 'Microsoft', 'X360S', 'Xbox 360 S', 'Xbox 360', 'Matte black Xbox 360 S with a wireless controller.'],
            ['Gaming Devices', 'Nintendo', 'GAMECUBE', 'Nintendo GameCube', 'GameCube', 'Indigo home console for Nintendo GameCube discs.'],
            ['Games', 'Re-Logic', 'TERRARIA', 'Terraria', 'PC', 'A sandbox adventure with underground exploration, building, crafting, and bosses.'],
            ['Games', 'Motion Twin', 'DEADCELLS', 'Dead Cells', 'PC', 'A fast-paced roguelite action platformer with branching routes and unlockable weapons.'],
            ['Games', 'Studio MDHR', 'CUPHEAD', 'Cuphead', 'PC', 'A run-and-gun action game with animated boss fights and local co-op.'],
        ];
        $retroPrices = ['WII' => 69.90, 'PS3SLIM' => 109.90, 'X360S' => 89.90, 'GAMECUBE' => 119.90];
        $prices = ['Gaming Devices' => [95, 410], 'Games' => [12, 55], 'Accessories' => [18, 65]];
        $fake = Factory::create();
        $fake->seed(4207);

        DB::transaction(function () use ($catalog, $retroPrices, $prices, $fake) {
            foreach ($catalog as $index => [$categoryName, $brandName, $code, $name, $platform, $description]) {
                [$minimum, $maximum] = $prices[$categoryName];
                $price = $fake->numberBetween($minimum, $maximum) + 0.90;
                $stock = $index % 8 === 0 ? 0 : $fake->numberBetween(3, 24);

                $category = Category::query()->firstOrCreate(['name' => $categoryName], ['is_active' => true]);
                $brand = Brand::query()->firstOrCreate(['name' => $brandName]);
                $product = Product::query()->firstOrCreate(['sku' => 'GC-CATALOG-'.$code], [
                    'name' => $name,
                    'category_id' => $category->id,
                    'brand_id' => $brand->id,
                    'brand' => $brand->name,
                    'description' => $description,
                    'platform' => $platform,
                    'price' => $retroPrices[$code] ?? $price,
                    'sale_price' => ! isset($retroPrices[$code]) && $index % 5 === 1 ? round($price * 0.85, 2) : null,
                    'stock' => $stock,
                    'condition' => isset($retroPrices[$code]) ? 'used' : 'new',
                    'is_active' => true,
                ]);
                $this->addImage($product, 'catalog-'.strtolower($code));
            }

            // Retain legacy rows for orders and reviews; the accurate listings are the public entries.
            $placeholders = [
                'GC-DEMO-101' => 'Neon Circuit',
                'GC-DEMO-102' => 'Orbital Quest',
                'GC-DEMO-201' => 'Arcade Pocket',
                'GC-DEMO-202' => 'Arcade Station',
                'GC-DEMO-301' => 'Pulse Wireless Controller',
            ];
            if (Product::query()->where('sku', 'GC-SHOWCASE-HEADSET')->where('is_active', true)->exists()) {
                $placeholders['GC-DEMO-302'] = 'Signal Gaming Headset';
            }
            foreach ($placeholders as $sku => $name) {
                Product::query()->where('sku', $sku)->where('name', $name)->where('is_active', true)
                    ->update(['is_active' => false]);
            }
        }, 3);
    }

    private function addImage(Product $product, string $basename): void
    {
        foreach (['jpg', 'png'] as $extension) {
            $path = 'assets/'.$basename.'.'.$extension;
            if (is_file(public_path($path))) {
                $product->images()->firstOrCreate(['is_primary' => true], [
                    'image_path' => $path,
                    'sort_order' => 0,
                ]);

                return;
            }
        }

        throw new RuntimeException('Missing catalog image: '.$basename);
    }
}
