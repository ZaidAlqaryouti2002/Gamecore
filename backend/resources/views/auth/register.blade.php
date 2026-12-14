@extends('layouts.store-auth')

@section('title', 'Create an account')

@section('content')
  <a class="skip-link" href="#account-form">Skip to registration</a>
  <main class="auth-layout">
    <section class="auth-panel" aria-labelledby="auth-title">
      <a class="back-to-store" href="{{ route('home') }}">
      <i class="bi bi-arrow-left" aria-hidden="true"></i> Back to home
      </a>
      <header class="auth-heading"><span class="auth-brand">GameCore</span>
        <h1 id="auth-title">Create an account</h1>
        <p>Track orders and manage your purchases.</p>
      </header>
      <form id="account-form" method="POST" action="{{ route('register.store') }}">
        @csrf
        <div class="auth-name-row">
          @foreach (['first_name' => ['First Name', 'given-name'], 'last_name' => ['Last Name', 'family-name']] as $key => [$label, $autocomplete])
            <div class="form-field">
              <label for="{{ $key }}">{{ $label }}</label>
              <div class="auth-input">
                <i class="bi bi-person" aria-hidden="true"></i>
                <input id="{{ $key }}" name="{{ $key }}" value="{{ old($key) }}" type="text"
                  autocomplete="{{ $autocomplete }}" placeholder="{{ ucfirst(strtolower($label)) }}" maxlength="78" required>
              </div>
            </div>
          @endforeach
        </div>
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
            <input id="password" name="password" type="password" autocomplete="new-password"
              placeholder="Create a password" minlength="8" aria-describedby="password-help" required>
            <button class="password-toggle" type="button" data-password="password"
              aria-controls="password" aria-label="Show password" aria-pressed="false" title="Show password">
              <i class="bi bi-eye" aria-hidden="true"></i>
            </button>
          </div>
          <p class="field-help" id="password-help">Use at least 8 characters, including a number.</p>
        </div>
        <div class="form-field">
          <label for="confirm-password">Confirm Password</label>
          <div class="password-field">
            <i class="bi bi-shield-check" aria-hidden="true"></i>
            <input id="confirm-password" name="password_confirmation" type="password"
              autocomplete="new-password" placeholder="Confirm your password" required>
            <button class="password-toggle" type="button" data-password="confirm-password"
              aria-controls="confirm-password" aria-label="Show confirm password"
              aria-pressed="false" title="Show confirm password">
              <i class="bi bi-eye" aria-hidden="true"></i>
            </button>
          </div>
        </div>
        @if ($errors->any())
          <ul class="auth-message" role="alert">
            @foreach ($errors->all() as $error)
              <li>{{ $error }}</li>
            @endforeach
          </ul>
        @endif
        <button class="auth-submit" id="submit-button" type="submit"><i class="bi bi-person-plus" aria-hidden="true"></i> Sign Up</button>
      </form>
      <p class="auth-switch">Already have an account? <a href="{{ route('login') }}">Sign In</a></p>
    </section>
  </main>
@endsection
