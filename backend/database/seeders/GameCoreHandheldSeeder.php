<?php

namespace Database\Seeders;

use App\Models\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class GameCoreHandheldSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            // Keep historical product IDs, order lines and reviews intact.
            Product::where('platform', 'PC')->where('is_active', true)->whereIn('sku', [
                'GC-CATALOG-HADES', 'GC-CATALOG-HOLLOW', 'GC-CATALOG-CELESTE',
                'GC-CATALOG-PORTAL2', 'GC-CATALOG-STARDEW', 'GC-CATALOG-WITCHER3',
                'GC-CATALOG-TERRARIA', 'GC-CATALOG-DEADCELLS', 'GC-CATALOG-CUPHEAD',
                'GC-SHOWCASE-SIGNAL-RIFT', 'GC-SHOWCASE-PULSE-75',
            ])->update(['is_active' => false]);

            $keyboard = Product::where('sku', 'GC-SHOWCASE-AUCTION-PULSE-75')->first();
            if ($keyboard) {
                $lots = $keyboard->auctions()->lockForUpdate()->get();
                if ($lots->every(fn ($lot) => ! $lot->bids()->exists())) {
                    $keyboard->auctions()->where('status', 'open')->update(['status' => 'cancelled']);
                    $keyboard->is_active = false;
                    $keyboard->save();
                }
            }

            foreach (['DECK' => 'PC', 'SWITCH' => 'Nintendo Switch', '3DS' => 'Nintendo 3DS'] as $code => $old) {
                Product::whereIn('sku', ['GC-CATALOG-'.$code, 'GC-SHOWCASE-AUCTION-'.$code])
                    ->where('platform', $old)
                    ->update(['platform' => $code === 'DECK' ? 'Handheld' : $old.', Handheld']);
            }
        }, 3);
    }
}
