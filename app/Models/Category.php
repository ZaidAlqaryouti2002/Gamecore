<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Category extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }

    protected static function booted(): void
    {
        static::creating(function (Category $category) {
            if ($category->slug) {
                return;
            }

            $base = substr(Str::slug($category->name), 0, 200) ?: 'category';
            $category->slug = $base;
            while (static::where('slug', $category->slug)->exists()) {
                $category->slug = $base.'-'.Str::lower(Str::random(8));
            }
        });
    }

    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }
}
