<?php

namespace App\Http\Controllers\Api;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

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
        $user->update($values);

        return response()->json(['data' => $this->customer($user)]);
    }

    private function customer(User $user): array
    {
        return $user->only(['id', 'name', 'email']) + ['google_connected' => $user->google_id !== null];
    }
}
