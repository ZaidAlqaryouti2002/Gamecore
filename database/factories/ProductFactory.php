<?php

namespace Database\Factories;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Product> */
class ProductFactory extends Factory
{
    public function definition(): array
    {
        return [
            'category_id' => Category::factory(),
            'name' => fake()->words(3, true),
            'sku' => fake()->unique()->bothify('GC-####-??'),
            'description' => fake()->sentence(),
            'price' => fake()->randomFloat(2, 10, 150),
            'stock' => fake()->numberBetween(10, 30),
            'is_active' => true,
        ];
    }
}
