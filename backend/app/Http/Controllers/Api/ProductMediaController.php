<?php

namespace App\Http\Controllers\Api;

use App\Models\Image;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProductMediaController
{
    public function __invoke(Request $request, string $file): StreamedResponse
    {
        $image = Image::query()->with('product')->where('image_path', 'api/product-media/'.$file)->firstOrFail();
        $admin = $request->user('web');
        abort_unless($image->product?->is_active || ($admin?->role === 'admin' && $admin->is_active), 404);

        $disk = Storage::disk('local');
        $path = 'product-media/'.$file;
        abort_unless($disk->exists($path), 404);

        return $disk->response($path, null, [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
