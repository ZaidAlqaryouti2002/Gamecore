<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Support\Facades\Schema;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CustomerPhotoTest extends TestCase
{

    public function test_customer_photo_is_private_and_removable(): void
    {
        config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => ':memory:']);
        Schema::create('users', function ($table) {
            $table->id();
            foreach (['name', 'email', 'password', 'remember_token', 'role', 'email_verified_at'] as $column) {
                $table->string($column)->nullable();
            }
            $table->boolean('is_active');
            $table->timestamps();
        });
        Storage::fake('local');
        $user = User::factory()->create(['role' => 'user', 'is_active' => true]);
        $fields = $user->only('name', 'email') + ['_method' => 'PATCH'];
        $this->actingAs($user, 'customer');
        $this->postJson('/api/store/profile', $fields + ['photo' => UploadedFile::fake()->createWithContent('bad.png', 'invalid')])->assertUnprocessable();
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=');
        $this->post('/api/store/profile', $fields + ['photo' => UploadedFile::fake()->createWithContent('test.png', $png)], ['Accept' => 'application/json'])->assertOk()->assertJsonStructure(['data' => ['photo']]);
        $this->get('/api/store/profile/photo')->assertOk()->assertHeader('Content-Type', 'image/png')->assertStreamedContent($png);
        $this->actingAs(User::factory()->create(['role' => 'user', 'is_active' => true]), 'customer')->getJson('/api/store/profile/photo')->assertNotFound();
        $this->actingAs($user, 'customer')->postJson('/api/store/profile', $fields + ['remove_photo' => 1])->assertOk();
        $this->getJson('/api/store/profile/photo')->assertNotFound();
    }
}
