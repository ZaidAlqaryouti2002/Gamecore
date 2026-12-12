<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\InvalidStateException;

class StoreGoogleController extends Controller
{
    public function redirect(Request $request): RedirectResponse
    {
        $linking = $request->boolean('link');
        $customer = $request->user('customer');
        if ($linking && (! $customer || $customer->role !== 'user' || ! $customer->is_active)) {
            return $this->storefront('/shop/login');
        }

        $destination = $linking ? '/shop/profile' : $this->destination($request);
        $request->session()->put('store.google', [
            'customer' => $linking ? $customer->id : null,
            'destination' => $destination,
            'cancel' => $linking ? '/shop/profile' : ($request->boolean('register') ? '/shop/register' : '/shop/login'),
        ]);

        if (! config('services.google.client_id') || ! config('services.google.client_secret') || ! config('services.google.redirect')) {
            return $this->feedback($request->session()->pull('store.google')['cancel'], 'failed');
        }

        return Socialite::driver('google')->scopes(['openid', 'profile', 'email'])->redirect();
    }

    public function callback(Request $request): RedirectResponse
    {
        $flow = $request->session()->pull('store.google');
        if (! $flow || $request->has('error') || ! $request->filled('code')) {
            return $this->feedback($flow['cancel'] ?? '/shop/login', 'cancelled');
        }
        try {
            $identity = Socialite::driver('google')->user();
        } catch (InvalidStateException|\GuzzleHttp\Exception\GuzzleException|\Illuminate\Http\Client\RequestException) {
            return $this->feedback($flow['cancel'], 'failed');
        }

        $email = strtolower((string) $identity->getEmail());
        $subject = (string) $identity->getId();
        if (($identity->user['email_verified'] ?? false) !== true || ! filter_var($email, FILTER_VALIDATE_EMAIL)
            || strlen($email) > 254 || $subject === '' || strlen($subject) > 191) {
            return $this->feedback($flow['cancel'], 'unverified');
        }

        try {
            if ($flow['customer'] !== null) {
                $customer = $request->user('customer');
                if (! $customer || $customer->role !== 'user' || ! $customer->is_active
                    || $customer->id !== $flow['customer'] || strtolower($customer->email) !== $email
                    || ($customer->google_id !== null && $customer->google_id !== $subject)) {
                    return $this->feedback('/shop/profile', 'link_failed');
                }

                $customer->forceFill(['google_id' => $subject])->save();

                return $this->feedback('/shop/profile', 'linked');
            }

            $customer = User::query()->where('google_id', $subject)->first();
            if (! $customer) {
                if (User::query()->where('email', $email)->exists()) {
                    return $this->feedback($flow['cancel'], 'existing');
                }
                $customer = new User;
                $customer->forceFill([
                    'name' => Str::limit(trim((string) $identity->getName()) ?: 'GameCore Player', 80, ''),
                    'email' => $email,
                    'email_verified_at' => now(),
                    'password' => Str::random(48),
                    'google_id' => $subject,
                    'role' => 'user',
                    'is_active' => true,
                ])->save();
            }
        } catch (UniqueConstraintViolationException) {
            return $this->feedback($flow['cancel'], $flow['customer'] !== null ? 'link_failed' : 'existing');
        }

        if ($customer->role !== 'user' || ! $customer->is_active) {
            return $this->feedback($flow['cancel'], 'unavailable');
        }
        Auth::guard('customer')->login($customer);
        $request->session()->regenerate();

        return $this->storefront($flow['destination']);
    }

    private function destination(Request $request): string
    {
        $auction = $request->query('auction');
        $buy = $request->query('buy');
        $auction = is_string($auction) && preg_match('/^[1-9][0-9]{0,18}$/D', $auction) ? $auction : null;
        $buy = is_string($buy) && preg_match('/^[1-9][0-9]{0,18}$/D', $buy) ? $buy : null;

        return match ($request->query('next')) {
            'cart' => '/shop/cart',
            'checkout' => '/shop/checkout'.($auction ? '?auction='.$auction : ($buy ? '?buy='.$buy : '')),
            'auction' => $auction ? '/shop/auctions/'.$auction : '/shop/auctions',
            default => '/shop',
        };
    }

    private function feedback(string $path, string $status): RedirectResponse
    {
        return $this->storefront($path.'?google='.$status);
    }

    private function storefront(string $path): RedirectResponse
    {
        return redirect()->away(rtrim(config('services.google.storefront_url'), '/').$path);
    }
}
