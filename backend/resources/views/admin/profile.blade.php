@extends('layouts.admin')

@section('title', 'My Profile')

@section('topbar-description')
    <p class="management-description">Manage your administrator account details.</p>
@endsection

@push('styles')
    <link rel="stylesheet" href="{{ asset('css/admin-management.css') }}">
@endpush

@section('content')
    @php($admin = request()->user())

    @php($initials = collect(preg_split('/\s+/u', trim($admin->name)))->take(2)->map(fn ($word) => mb_substr($word, 0, 1))->implode(''))
    <div class="admin-profile">
        <section class="management-card profile-identity" aria-label="Administrator profile">
            <span class="profile-avatar" aria-hidden="true">
                {{ mb_strtoupper($initials) }}
            </span>
            <h2>{{ $admin->name }}</h2>
            <p>{{ $admin->email }}</p>
            <span class="profile-role"><i class="bi bi-shield-check" aria-hidden="true"></i>Administrator</span>
        </section>
        <section class="management-card profile-details" aria-labelledby="admin-account-title">
            <h2 id="admin-account-title">Account details</h2>
            <form class="admin-profile-form" action="{{ route('admin.profile.update') }}" method="POST">
                @csrf
                @method('PATCH')

                @foreach (['name' => ['Full name', 'text', 'name', 255], 'email' => ['Email address', 'email', 'email', 255], 'phone' => ['Phone number (optional)', 'tel', 'tel', 20]] as $field => [$label, $type, $autocomplete, $max])
                    <div>
                        <label for="profile-{{ $field }}">{{ $label }}</label>
                        <input id="profile-{{ $field }}" name="{{ $field }}" type="{{ $type }}" autocomplete="{{ $autocomplete }}"
                               maxlength="{{ $max }}" value="{{ old($field, $admin->{$field}) }}" @required($field !== 'phone')
                               @error($field) aria-invalid="true" aria-describedby="profile-{{ $field }}-error" @enderror>
                        @error($field)
                            <p class="management-error" id="profile-{{ $field }}-error" role="alert">{{ $message }}</p>
                        @enderror
                    </div>
                @endforeach

                <footer>
                    @if (session('success'))
                        <span class="admin-profile-success" role="status">{{ session('success') }}</span>
                    @endif
                    <a class="dashboard-tool" href="{{ route('admin.profile') }}">Reset</a>
                    <button class="management-primary" type="submit"><i class="bi bi-check2" aria-hidden="true"></i>Save changes</button>
                </footer>
            </form>
        </section>
    </div>
@endsection
