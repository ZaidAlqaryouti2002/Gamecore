<?php

namespace App\Http\Controllers\Api;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class StoreAccountController
{
    public function session(Request $request): JsonResponse
    {
        $user = $request->user('customer');

        return response()->json([
            'token' => csrf_token(),
            'customer' => $user?->role === 'user' && $user->is_active ? $this->customer($user) : null,
        ])->header('Cache-Control', 'no-store');
    }

    public function update(Request $request): JsonResponse
    {
        $user = $request->user('customer');
        $request->merge(['email' => is_string($request->email) ? strtolower($request->email) : $request->email]);
        $values = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:80'],
            'email' => ['required', 'email', 'max:254', Rule::unique('users')->ignore($user)],
        ]);
        $request->validate([
            'photo' => ['sometimes', 'file', 'max:2048', 'mimetypes:image/jpeg,image/png,image/webp', 'dimensions:max_width=4096,max_height=4096'],
            'remove_photo' => ['sometimes', 'boolean'],
        ]);

        $disk = Storage::disk('local');
        $path = $this->photoPath($user);
        if ($request->hasFile('photo')) {
            abort_unless($disk->put($path, $request->file('photo')->get()), 500, 'Could not save your photo.');
        } elseif ($request->boolean('remove_photo')) {
            abort_unless($disk->delete($path), 500, 'Could not remove your photo.');
        }
        $user->update($values);

        return response()->json(['data' => $this->customer($user)]);
    }

    private function photoPath(User $user): string
    {
        return 'customer-photos/'.$user->getKey().'.img';
    }

    public function photo(Request $request): StreamedResponse
    {
        $path = $this->photoPath($request->user('customer'));
        $disk = Storage::disk('local');
        abort_unless($disk->exists($path), 404);

        return $disk->response($path, null, [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    private function customer(User $user): array
    {
        $photo = Storage::disk('local')->exists($this->photoPath($user))
            ? ['photo' => '/api/store/profile/photo?v='.bin2hex(random_bytes(6))]
            : [];

        return $photo + $user->only(['id', 'name', 'email']) + ['google_connected' => $user->google_id !== null];
    }
}
