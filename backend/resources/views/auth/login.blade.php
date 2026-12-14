@extends('layouts.store-auth')

@section('title', ($adminLogin ?? false) ? 'Admin Sign In' : 'Sign In')

@section('content')
  <a class="skip-link" href="#account-form">Skip to sign in</a>
  <main class="auth-layout">
    <section class="auth-panel" aria-labelledby="auth-title">
      <div class="auth-tools">
        <a class="back-to-store" href="{{ route('home') }}">
      <i class="bi bi-arrow-left" aria-hidden="true"></i> Back to home
        </a>
        @if ($adminLogin ?? false)
          <button type="button" class="admin-theme-toggle" data-admin-theme-toggle aria-label="Light mode" aria-pressed="false"><i class="bi bi-sun" aria-hidden="true"></i><i class="bi bi-moon-stars" aria-hidden="true"></i></button>
        @endif
      </div>
      <header class="auth-heading"><span class="auth-brand">GameCore</span>
        <h1 id="auth-title">@if ($adminLogin ?? false) <i class="bi bi-shield-lock" aria-hidden="true"></i> @endif {{ ($adminLogin ?? false) ? 'Admin sign in' : 'Welcome back' }}</h1>
        <p>{{ ($adminLogin ?? false) ? 'Sign in to manage GameCore.' : 'Sign in to your GameCore account.' }}</p>
      </header>
      <form id="account-form" method="POST" action="{{ route(($adminLogin ?? false) ? 'admin.login.store' : 'login.store') }}">
        @csrf
        <div class="form-field">
          <label for="email">Email Address</label>
          <div class="auth-input">
            <i class="bi bi-envelope" aria-hidden="true"></i>
            <input id="email" name="email" value="{{ old('email') }}" type="email" autocomplete="username"
            placeholder="Enter your email address" maxlength="254" required>
          </div>
        </div>
        <div class="form-field">
          <label for="password">Password</label>
          <div class="password-field">
            <i class="bi bi-lock" aria-hidden="true"></i>
            <input id="password" name="password" type="password"
              autocomplete="current-password" placeholder="Enter your password" required>
            <button class="password-toggle" type="button" data-password="password"
              aria-controls="password" aria-label="Show password" aria-pressed="false" title="Show password">
              <i class="bi bi-eye" aria-hidden="true"></i>
            </button>
          </div>
        </div>
        @unless($adminLogin ?? false)
        <label class="checkbox-label" for="remember-me">
          <input id="remember-me" name="remember" type="checkbox" value="1" @checked(old('remember'))>
          <span>Remember me</span>
        </label>
        @endunless
        @if ($errors->any())
          <ul class="auth-message" role="alert">
            @foreach ($errors->all() as $error)
              <li>{{ $error }}</li>
            @endforeach
          </ul>
        @endif
        <button class="auth-submit" id="submit-button" type="submit"><i class="bi bi-box-arrow-in-right" aria-hidden="true"></i> Sign In</button>
      </form>
      @unless($adminLogin ?? false)
      <p class="auth-switch">New here? <a href="{{ route('register') }}">Create an account</a></p>
      @endunless
    </section>
  </main>
@endsection
