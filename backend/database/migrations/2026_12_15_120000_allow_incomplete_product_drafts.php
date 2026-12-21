<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->unsignedBigInteger('category_id')->nullable()->change();
            $table->string('sku')->nullable()->change();
            $table->decimal('price', 10, 2)->nullable()->change();
            $table->boolean('media_managed')->default(false);
        });
    }

    public function down(): void
    {
        if (DB::table('products')->whereNull('category_id')->orWhereNull('sku')->orWhereNull('price')->exists()) {
            throw new RuntimeException('Complete or remove incomplete product drafts before rolling back.');
        }

        Schema::table('products', function (Blueprint $table) {
            $table->unsignedBigInteger('category_id')->nullable(false)->change();
            $table->string('sku')->nullable(false)->change();
            $table->decimal('price', 10, 2)->nullable(false)->change();
            $table->dropColumn('media_managed');
        });
    }
};
