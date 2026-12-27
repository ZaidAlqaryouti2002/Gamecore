<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class GameCorePricingSeeder extends Seeder
{
    // Demo estimates in JOD: acquisition cost, list price, promotional price.
    private const PRICES = [
        'GC-DEMO-101' => [19, 30, null],
        'GC-DEMO-102' => [31, 45, null],
        'GC-DEMO-201' => [62, 89, null],
        'GC-DEMO-202' => [130, 179, null],
        'GC-DEMO-301' => [22, 35, null],
        'GC-DEMO-302' => [26, 40, null],
        'GC-SHOWCASE-GTA-VI' => [43, 55, null],
        'GC-SHOWCASE-PS5' => [345, 399, 379],
        'GC-SHOWCASE-HEADSET' => [30, 50, 45],
        'GC-DEMO-AUCTION-PS5' => [170, 250, null],
        'GC-CATALOG-PS4' => [155, 189, null],
        'GC-CATALOG-XSX' => [515, 600, null],
        'GC-CATALOG-SWITCH' => [178, 219, null],
        'GC-CATALOG-DECK' => [290, 349, null],
        'GC-CATALOG-WIIU' => [120, 156, null],
        'GC-CATALOG-3DS' => [130, 169, null],
        'GC-CATALOG-HADES' => [24, 39, 32],
        'GC-CATALOG-HOLLOW' => [20, 31, null],
        'GC-CATALOG-CELESTE' => [13, 20, null],
        'GC-CATALOG-PORTAL2' => [12, 19, null],
        'GC-CATALOG-STARDEW' => [18, 29, null],
        'GC-CATALOG-WITCHER3' => [23, 39, 32],
        'GC-CATALOG-JOYCON' => [45, 58, null],
        'GC-CATALOG-XBOXPAD' => [27, 35, null],
        'GC-CATALOG-WIIPAD' => [16, 25, null],
        'GC-CATALOG-SWITCHPRO' => [43, 56, null],
        'GC-CATALOG-MOVE' => [31, 55, 47],
        'GC-CATALOG-GCPAD' => [23, 35, null],
        'GC-SHOWCASE-PULSE-75' => [29, 55, 48],
        'GC-SHOWCASE-RELAY-DOCK' => [17, 30, null],
        'GC-SHOWCASE-SIGNAL-RIFT' => [9, 18, 15],
        'GC-SHOWCASE-AUCTION-DECK' => [135, 145, null],
        'GC-SHOWCASE-AUCTION-SWITCH' => [80, 85, null],
        'GC-SHOWCASE-AUCTION-3DS' => [39, 42, null],
        'GC-SHOWCASE-AUCTION-PS4' => [52, 55, null],
        'GC-SHOWCASE-AUCTION-GCPAD' => [9, 12, null],
        'GC-SHOWCASE-AUCTION-XBOXPAD' => [20, 22, null],
        'GC-SHOWCASE-AUCTION-SWITCHPRO' => [17, 19, null],
        'GC-CATALOG-WII' => [40, 70, null],
        'GC-CATALOG-PS3SLIM' => [60, 110, null],
        'GC-CATALOG-X360S' => [42, 75, null],
        'GC-CATALOG-GAMECUBE' => [78, 120, null],
        'GC-CATALOG-TERRARIA' => [9, 14, null],
        'GC-CATALOG-DEADCELLS' => [22, 36, null],
        'GC-CATALOG-CUPHEAD' => [21, 30, null],
        'GC-SHOWCASE-AUCTION-XBOXPAD-USED' => [11, 14, null],
        'GC-SHOWCASE-AUCTION-WII' => [29, 34, null],
        'GC-SHOWCASE-AUCTION-WIIU' => [50, 58, null],
        'GC-SHOWCASE-AUCTION-PS3SLIM' => [42, 48, null],
        'GC-SHOWCASE-AUCTION-X360S' => [33, 39, null],
        'GC-SHOWCASE-AUCTION-GAMECUBE' => [49, 56, null],
        'GC-SHOWCASE-AUCTION-XSX' => [160, 169, null],
        'GC-SHOWCASE-AUCTION-JOYCON' => [16, 18, null],
        'GC-SHOWCASE-AUCTION-WIIPAD' => [6, 8, null],
        'GC-SHOWCASE-AUCTION-MOVE' => [8, 10, null],
        'GC-SHOWCASE-AUCTION-PULSE-75' => [18, 23, null],
        'GC-SHOWCASE-AUCTION-RELAY-DOCK' => [7, 9, null],
        'GC-SHOWCASE-AUCTION-CUPHEAD-SWITCH' => [10, 12, null],
        'GC-SHOWCASE-AUCTION-DEADCELLS-PS4' => [8, 10, null],
        'GC-CATALOG-ASTRO' => [34, 45, null],
        'GC-CATALOG-GT7' => [29, 40, null],
        'GC-CATALOG-RIFT' => [24, 35, null],
        'GC-CATALOG-SACKBOY' => [21, 30, null],
        'GC-CATALOG-MK8' => [34, 43, null],
        'GC-CATALOG-ODYSSEY' => [31, 40, null],
        'GC-CATALOG-TOTK' => [39, 50, null],
        'GC-CATALOG-WONDER' => [33, 43, null],
        'GC-CATALOG-FH5' => [28, 38, null],
        'GC-CATALOG-MINECRAFT' => [14, 20, null],
        'GC-CATALOG-ORI' => [15, 23, null],
        'GC-CATALOG-SONIC' => [20, 30, null],
        'GC-CATALOG-ALLY' => [380, 440, null],
        'GC-CATALOG-LEGION' => [410, 480, null],
        'GC-CATALOG-LITE' => [149, 199, 179],
        'GC-CATALOG-OLED' => [245, 299, null],
        'GC-CATALOG-SWCASE' => [11, 20, null],
        'GC-CATALOG-ACNH' => [28, 40, 36],
        'GC-CATALOG-KIRBY' => [32, 43, null],
        'GC-CATALOG-LUIGI' => [27, 40, 36],
        'GC-CATALOG-SPLAT3' => [34, 45, null],
        'GC-CATALOG-PIKMIN' => [31, 40, null],
        'GC-CATALOG-SPYRO' => [15, 25, 21],
        'GC-CATALOG-RARE' => [13, 20, null],
        'GC-CATALOG-LBP3' => [10, 15, null],
        'GC-CATALOG-RETURNAL' => [23, 35, null],
        'GC-CATALOG-SM2' => [33, 45, null],
        'GC-CATALOG-XSX-DIGITAL' => [470, 550, null],
        'GC-CATALOG-XBOX-SHOCK-BLUE' => [38, 50, null],
        'GC-CATALOG-XBOX-WIRELESS-HEADSET' => [105, 135, null],
        'GC-CATALOG-XBOX-PLAY-CHARGE' => [14, 20, null],
        'GC-AUCTION-48H-XSX-DISC' => [225, 240, null],
        'GC-AUCTION-48H-SWITCH-OLED' => [105, 110, null],
        'GC-AUCTION-48H-PS4-BUNDLE' => [70, 75, null],
    ];

    public function run(): void
    {
        DB::transaction(function () {
            foreach (self::PRICES as $sku => [$cost, $price, $sale]) {
                // Keep prices edited by the admin on subsequent seed runs.
                DB::table('products')->where('sku', $sku)->whereNull('cost_price')->update([
                    'cost_price' => $cost,
                    'price' => $price,
                    'sale_price' => $sale,
                ]);
            }
        });
    }
}
