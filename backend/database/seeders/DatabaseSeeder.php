<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            GameCoreDemoSeeder::class,
            GameCoreCatalogSeeder::class,
            GameCoreExpandedCatalogSeeder::class,
            GameCoreAuctionSeeder::class,
            GameCoreShowcaseSeeder::class,
            GameCoreHandheldSeeder::class,
            GameCoreXboxShowcaseSeeder::class,
            GameCorePricingSeeder::class,
        ]);
    }
}
