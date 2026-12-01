@extends('layouts.admin')

@section('title', $title)
@section('topbar-description')
    <p class="management-description">{{ $subtitle }}</p>
@endsection

@push('styles')
    <link rel="stylesheet" href="{{ asset('css/admin-management.css') }}">
@endpush

@section('content')
    <section class="management-card" aria-labelledby="record-facts">
        <header class="management-dialog-header">
            <h2 id="record-facts">Details</h2>
            <a class="management-back" href="{{ route('admin.'.$resource.'.index') }}">
                <i class="bi bi-arrow-left" aria-hidden="true"></i> Back to {{ ucfirst($resource) }}
            </a>
        </header>
        <dl class="management-facts">
            @foreach ($facts as $label => $value)
                <div @class(['management-fact-wide' => in_array($label, ['Description', 'Notes', 'Order items', 'Shipping address'])])>
                    <dt>{{ $label }}</dt>
                    <dd>
                        @if (is_array($value) && $value)
                            <ul>@foreach ($value as $item)<li>{{ $item }}</li>@endforeach</ul>
                        @else
                            {{ $value === null || $value === '' || $value === [] ? '—' : $value }}
                        @endif
                    </dd>
                </div>
            @endforeach
        </dl>
    </section>
@endsection
