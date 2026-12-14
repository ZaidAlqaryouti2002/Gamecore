<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class CustomerAuthController extends Controller
{
    public function login(Request $request): RedirectResponse|JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email', 'max:254'],
            'password' => ['required', 'string', 'max:255'],
        ]);

        $credentials['email'] = strtolower($credentials['email']);

        $guard = Auth::guard($request->routeIs('store.auth.*') ? 'customer' : 'web');
        if (! $guard->attempt($credentials + ['role' => 'user', 'is_active' => true], $request->boolean('remember'))) {
            throw ValidationException::withMessages([
                'email' => 'The provided credentials do not match our records.',
            ]);
        }

        $request->session()->regenerate();

        return $request->routeIs('store.auth.*') ? response()->json(['message' => 'Signed in.']) : to_route('home');
    }

    public function register(Request $request): RedirectResponse|JsonResponse
    {
        $request->merge(['email' => is_string($request->email) ? strtolower($request->email) : $request->email]);

        // Keep accepting the original single-name payload from existing clients.
        if ($request->hasAny(['first_name', 'last_name'])) {
            $names = $request->validate([
                'first_name' => ['required', 'string', 'max:78'],
                'last_name' => ['required', 'string', 'max:78'],
            ]);
            $request->merge(['name' => trim($names['first_name']).' '.trim($names['last_name'])]);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:80'],
            'email' => ['required', 'email', 'max:254', 'unique:users,email'],
            'password' => ['required', 'string', 'max:72', 'confirmed', Password::min(8)->numbers()],
        ]);

        $user = User::create($validated);
        Auth::guard($request->routeIs('store.auth.*') ? 'customer' : 'web')->login($user);
        $request->session()->regenerate();

        return $request->routeIs('store.auth.*') ? response()->json(['message' => 'Signed in.']) : to_route('home');
    }

    public function logout(Request $request): RedirectResponse|JsonResponse
    {
        if ($request->routeIs('store.auth.*')) {
            Auth::guard('customer')->logout();
            $request->session()->forget('store.guest_cart');
            $request->session()->regenerate(true);

            return response()->json(['message' => 'Signed out.']);
        }

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return to_route('login');
    }
}
