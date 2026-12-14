<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $this->rename('Consoles', 'consoles', 'Gaming Devices', 'gaming-devices');
    }

    public function down(): void
    {
        $this->rename('Gaming Devices', 'gaming-devices', 'Consoles', 'consoles');
    }

    private function rename(string $oldName, string $oldSlug, string $name, string $slug): void
    {
        $category = DB::table('categories')->where('slug', $oldSlug)->where('name', $oldName)->first();
        if (! $category) {
            return;
        }

        $changes = compact('name', 'slug');
        if ($category->description === 'Browse '.strtolower($oldName).' in the GameCore catalog.') {
            $changes['description'] = 'Browse '.strtolower($name).' in the GameCore catalog.';
        }
        DB::table('categories')->where('id', $category->id)->update($changes);
    }
};
