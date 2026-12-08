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
            ['Consoles', 'Sony', 'PS4', 'PlayStation 4', 'PS4', 'A home console for the PlayStation 4 library.'],
            ['Consoles', 'Microsoft', 'XSX', 'Xbox Series X', 'Xbox', 'An Xbox home console with a disc drive.'],
            ['Consoles', 'Nintendo', 'SWITCH', 'Nintendo Switch', 'Nintendo Switch', 'Play docked or take your games on the go.'],
            ['Consoles', 'Valve', 'DECK', 'Steam Deck', 'PC', 'A handheld for compatible Steam games.'],
            ['Consoles', 'Nintendo', 'WIIU', 'Nintendo Wii U', 'Wii U', 'A home console with a touchscreen GamePad.'],
            ['Consoles', 'Nintendo', '3DS', 'Nintendo 3DS', 'Nintendo 3DS', 'A dual-screen handheld for Nintendo 3DS games.'],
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
        ];
        $prices = ['Consoles' => [95, 410], 'Games' => [12, 55], 'Accessories' => [18, 65]];
        $fake = Factory::create();
        $fake->seed(4207);

        DB::transaction(function () use ($catalog, $prices, $fake) {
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
                    'price' => $price,
                    'sale_price' => $index % 5 === 1 ? round($price * 0.85, 2) : null,
                    'stock' => $stock,
                    'condition' => 'new',
                    'is_active' => true,
                ]);
                $this->addImage($product, 'catalog-'.strtolower($code));
            }

            // Existing fictional demo products use illustrative category imagery.
            $illustrations = [
                'GC-DEMO-101' => 'catalog-portal2',
                'GC-DEMO-102' => 'catalog-hades',
                'GC-DEMO-201' => 'catalog-deck',
                'GC-DEMO-202' => 'catalog-wiiu',
                'GC-DEMO-301' => 'catalog-xboxpad',
                'GC-DEMO-302' => 'demo-headset',
            ];
            foreach (Product::query()->whereIn('sku', array_keys($illustrations))->get() as $product) {
                $this->addImage($product, $illustrations[$product->sku]);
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
