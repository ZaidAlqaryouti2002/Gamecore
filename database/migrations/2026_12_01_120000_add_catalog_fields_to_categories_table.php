<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->string('slug')->nullable()->unique();
            $table->boolean('is_active')->default(true);
        });

        DB::table('categories')->select('id', 'name')->chunkById(200, function ($categories) {
            foreach ($categories as $category) {
                $base = substr(Str::slug($category->name), 0, 200) ?: 'category';
                $slug = $base;
                for ($suffix = 2; DB::table('categories')->where('slug', $slug)->exists(); $suffix++) {
                    $slug = $base.'-'.$suffix;
                }
                DB::table('categories')->where('id', $category->id)->update(['slug' => $slug]);
            }
        });

        Schema::table('categories', function (Blueprint $table) {
            $table->string('slug')->nullable(false)->change();
        });
    }

    public function down(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->dropUnique(['slug']);
            $table->dropColumn(['slug', 'is_active']);
        });
    }
};
