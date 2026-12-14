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
            ['Gaming Devices', 'Sony', 'GC-SHOWCASE-PS5', 'PlayStation 5 Slim', 'A compact PlayStation 5 console for PS5 games.', 'PS5', '399.00', '379.00', 8, 'demo-ps5.png'],
            ['Accessories', 'GameCore', 'GC-SHOWCASE-HEADSET', 'Wireless Gaming Headset', 'A wireless headset for gaming and voice chat.', 'Multi-platform', '49.90', '44.90', 12, 'demo-headset.png'],
            ['Games', 'Sony', 'GC-CATALOG-ASTRO', 'Astro Bot', 'Explore miniature worlds and rescue stranded bots using inventive power-ups.', 'PS5', '44.90', null, 12, 'catalog-astro.jpg'],
            ['Games', 'Sony', 'GC-CATALOG-GT7', 'Gran Turismo 7', 'Collect cars, tune their handling and compete on circuits around the world.', 'PS5', '39.90', null, 8, 'catalog-gt7.jpg'],
            ['Games', 'Sony', 'GC-CATALOG-RIFT', 'Ratchet & Clank: Rift Apart', 'Jump between dimensions as Ratchet and Rivet to reunite with Clank.', 'PS5', '34.90', null, 6, 'catalog-rift.jpg'],
            ['Games', 'Sony', 'GC-CATALOG-SACKBOY', 'Sackboy: A Big Adventure', 'Travel through Craftworld solo or team up in cooperative platforming stages.', 'PS5', '29.90', null, 9, 'catalog-sackboy.jpg'],
            ['Games', 'Nintendo', 'GC-CATALOG-MK8', 'Mario Kart 8 Deluxe', 'Race through Mushroom Kingdom tracks or challenge friends in Battle Mode.', 'Nintendo Switch', '42.90', null, 14, 'catalog-mk8.jpg'],
            ['Games', 'Nintendo', 'GC-CATALOG-ODYSSEY', 'Super Mario Odyssey', 'Join Mario and Cappy on a globe-trotting hunt for Power Moons.', 'Nintendo Switch', '39.90', null, 10, 'catalog-odyssey.jpg'],
            ['Games', 'Nintendo', 'GC-CATALOG-TOTK', 'The Legend of Zelda: Tears of the Kingdom', 'Explore the skies and depths of Hyrule and build devices to solve puzzles.', 'Nintendo Switch', '49.90', null, 7, 'catalog-totk.jpg'],
            ['Games', 'Nintendo', 'GC-CATALOG-WONDER', 'Super Mario Bros. Wonder', 'Discover how Wonder Flowers transform stages in the Flower Kingdom.', 'Nintendo Switch', '42.90', null, 11, 'catalog-wonder.jpg'],
            ['Games', 'Xbox Game Studios', 'GC-CATALOG-FH5', 'Forza Horizon 5', 'Explore Mexico in an open-world driving festival with road and off-road events.', 'Xbox Series X, Xbox One', '37.90', null, 9, 'catalog-fh5.jpg'],
            ['Games', 'Xbox Game Studios', 'GC-CATALOG-MINECRAFT', 'Minecraft', 'Build with blocks, explore caves and create worlds in Creative or Survival mode.', 'Xbox One', '19.90', null, 17, 'catalog-minecraft.jpg'],
            ['Games', 'Xbox Game Studios', 'GC-CATALOG-ORI', 'Ori and the Will of the Wisps', 'Guide Ori through the forests of Niwen and unlock new ways to traverse the world.', 'Xbox One', '22.90', null, 8, 'catalog-ori.jpg'],
            ['Games', 'SEGA', 'GC-CATALOG-SONIC', 'Sonic Superstars', 'Speed through the Northstar Islands as Sonic, Tails, Knuckles or Amy.', 'Xbox Series X, Xbox One', '29.90', null, 6, 'catalog-sonic.jpg'],
            ['Gaming Devices', 'ASUS', 'GC-CATALOG-ALLY', 'ROG Ally Z1 Extreme', 'White 7-inch handheld with a Ryzen Z1 Extreme processor, a 120 Hz display and 512 GB of storage.', 'Handheld', '439.90', null, 6, 'catalog-ally.jpg'],
            ['Gaming Devices', 'Lenovo', 'GC-CATALOG-LEGION', 'Lenovo Legion Go', '8.8-inch handheld with detachable controllers, an integrated kickstand and 512 GB of storage.', 'Handheld', '479.90', null, 5, 'catalog-legion.jpg'],
            ['Gaming Devices', 'Nintendo', 'GC-CATALOG-LITE', 'Nintendo Switch Lite — Turquoise', 'Compact Nintendo Switch with built-in controls for games that support handheld mode.', 'Nintendo Switch, Handheld', '149.90', '145.90', 10, 'catalog-lite.jpg'],
            ['Gaming Devices', 'Nintendo', 'GC-CATALOG-OLED', 'Nintendo Switch OLED — White', 'Switch between handheld and TV play with a 7-inch OLED screen and white Joy-Con controllers.', 'Nintendo Switch, Handheld', '259.90', null, 7, 'catalog-oled.jpg'],
            ['Accessories', 'Nintendo', 'GC-CATALOG-SWCASE', 'Nintendo Switch OLED Carrying Case', 'Black carrying case with a screen protector for the Nintendo Switch OLED model.', 'Nintendo Switch', '19.90', null, 15, 'catalog-swcase.jpg'],
            ['Games', 'Nintendo', 'GC-CATALOG-ACNH', 'Animal Crossing: New Horizons', 'Settle on a deserted island, design your home and meet the animal residents.', 'Nintendo Switch', '39.90', '35.90', 9, 'catalog-acnh.jpg'],
            ['Games', 'Nintendo', 'GC-CATALOG-KIRBY', 'Kirby and the Forgotten Land', 'Explore abandoned cities and rescue Waddle Dees with Kirby’s copy abilities.', 'Nintendo Switch', '42.90', null, 7, 'catalog-kirby.jpg'],
            ['Games', 'Nintendo', 'GC-CATALOG-LUIGI', 'Luigi’s Mansion 3', 'Search a haunted hotel floor by floor and solve puzzles with Gooigi.', 'Nintendo Switch', '39.90', '35.90', 6, 'catalog-luigi.jpg'],
            ['Games', 'Nintendo', 'GC-CATALOG-SPLAT3', 'Splatoon 3', 'Team up to cover the arena in ink or explore the Splatlands in story mode.', 'Nintendo Switch', '44.90', null, 11, 'catalog-splat3.jpg'],
            ['Games', 'Nintendo', 'GC-CATALOG-PIKMIN', 'Pikmin 4', 'Lead tiny Pikmin and Oatchi on a rescue mission across a mysterious planet.', 'Nintendo Switch', '39.90', null, 8, 'catalog-pikmin.jpg'],
            ['Games', 'Activision', 'GC-CATALOG-SPYRO', 'Spyro Reignited Trilogy', 'Glide through three remastered Spyro adventures and collect gems across the Dragon Realms.', 'Xbox One', '24.90', '20.90', 8, 'catalog-spyro.jpg'],
            ['Games', 'Microsoft', 'GC-CATALOG-RARE', 'Rare Replay', 'Discover a collection of 30 games from Rare with bonus challenges and behind-the-scenes extras.', 'Xbox One', '19.90', null, 7, 'catalog-rare.jpg'],
            ['Games', 'Sony', 'GC-CATALOG-LBP3', 'LittleBigPlanet 3', 'Join Sackboy and friends to solve platforming puzzles across Bunkum.', 'PS4', '14.90', null, 6, 'catalog-lbp3.jpg'],
            ['Games', 'Sony', 'GC-CATALOG-RETURNAL', 'Returnal', 'Explore a shifting alien world as Selene and uncover the mystery of a repeating time loop.', 'PS5', '34.90', null, 4, 'catalog-returnal.jpg'],
            ['Games', 'Sony', 'GC-CATALOG-SM2', 'Marvel’s Spider-Man 2', 'Switch between Peter Parker and Miles Morales as you swing across New York City.', 'PS5', '44.90', null, 10, 'catalog-sm2.jpg'],
        ];

        DB::transaction(function () use ($catalog) {
            foreach ($catalog as [$categoryName, $brandName, $sku, $name, $description, $platform, $price, $salePrice, $stock, $image]) {
                $category = Category::query()->firstOrCreate(['name' => $categoryName], [
                    'slug' => \Illuminate\Support\Str::slug($categoryName),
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
