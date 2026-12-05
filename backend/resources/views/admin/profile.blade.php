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

    <section class="management-card admin-profile" aria-labelledby="admin-account-title">
        <h2 id="admin-account-title"><i class="bi bi-person-circle" aria-hidden="true"></i> Account details</h2>

        @if (session('success'))
            <p class="admin-profile-success" role="status">{{ session('success') }}</p>
        @endif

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
                <a class="management-back" href="{{ route('admin.dashboard') }}">Cancel</a>
                <button class="management-primary" type="submit">Save changes</button>
            </footer>
        </form>
    </section>
@endsection
