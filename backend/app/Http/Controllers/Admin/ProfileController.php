<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $admin = $request->user();
        $data = $admin->only('name', 'email', 'phone');
        $data['photo'] = $admin->adminPhotoUrl();

        return response()->json(['data' => $data])
            ->header('Cache-Control', 'no-store');
    }

    public function photo(Request $request): StreamedResponse
    {
        $path = $request->user()->adminPhotoPath();
        $disk = Storage::disk('local');
        abort_unless($disk->exists($path), 404);

        return $disk->response($path, null, [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function __invoke(Request $request): RedirectResponse|JsonResponse
    {
        $admin = $request->user();
        $fields = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($admin)],
            'phone' => ['nullable', 'string', 'max:20'],
            'photo' => ['nullable', 'file', 'max:2048', 'mimetypes:image/jpeg,image/png,image/webp', 'dimensions:max_width=4096,max_height=4096'],
            'remove_photo' => ['sometimes', 'boolean'],
        ]);

        $disk = Storage::disk('local');
        if ($request->hasFile('photo')) {
            abort_unless($disk->put($admin->adminPhotoPath(), $request->file('photo')->get()), 500, 'Could not save your photo.');
        } elseif ($request->boolean('remove_photo')) {
            abort_unless($disk->delete($admin->adminPhotoPath()), 500, 'Could not remove your photo.');
        }

        $admin->forceFill(\Illuminate\Support\Arr::only($fields, ['name', 'email', 'phone']));
        if ($admin->isDirty('email')) {
            $admin->email_verified_at = null;
        }
        $admin->save();

        if ($request->expectsJson()) {
            return $this->show($request);
        }

        return to_route('admin.profile')->with('success', 'Profile updated.');
    }
}
