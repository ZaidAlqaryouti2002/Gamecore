<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->foreignId('brand_id')->nullable()->constrained()->nullOnDelete();
            $table->enum('condition', ['new', 'used'])->default('new');
        });

        DB::table('products')->select('id', 'brand')->whereNotNull('brand')->chunkById(200, function ($products) {
            foreach ($products as $product) {
                $name = trim($product->brand);
                if ($name === '') {
                    continue;
                }

                $brandId = DB::table('brands')->where('name', $name)->value('id');
                if ($brandId === null) {
                    $brandId = DB::table('brands')->insertGetId([
                        'name' => $name,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }

                DB::table('products')->where('id', $product->id)->update(['brand_id' => $brandId]);
            }
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropConstrainedForeignId('brand_id');
            $table->dropColumn('condition');
        });
    }
};
