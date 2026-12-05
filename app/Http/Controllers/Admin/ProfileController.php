<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json(['data' => $request->user()->only('name', 'email', 'phone')])
            ->header('Cache-Control', 'no-store');
    }

    public function __invoke(Request $request): RedirectResponse|JsonResponse
    {
        $admin = $request->user();
        $fields = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($admin)],
            'phone' => ['nullable', 'string', 'max:20'],
        ]);

        $admin->forceFill($fields);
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
