<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>GameCore | @yield('title')</title>
  <link rel="icon" href="{{ asset(($adminLogin ?? false) ? 'assets/gc-favicon.svg' : 'gamecore-favicon.svg') }}" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700;800&amp;display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{{ asset('vendor/bootstrap-icons/bootstrap-icons.min.css') }}">
  @if ($adminLogin ?? false)
    <link rel="stylesheet" href="{{ asset('css/admin.css') }}">
    <script type="module" src="{{ asset('js/admin-theme.js') }}"></script>
  @endif
  <link rel="stylesheet" href="{{ asset('css/gamecore-auth.css') }}">
</head>
<body class="auth-theme-soft{{ ($adminLogin ?? false) ? ' auth-theme-admin' : '' }}">
  @yield('content')
  <script src="{{ asset('js/password-toggle.js') }}" defer></script>
</body>
</html>
