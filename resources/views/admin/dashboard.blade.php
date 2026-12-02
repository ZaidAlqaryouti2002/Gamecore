@extends('layouts.admin')

@section('title', 'Dashboard')

@push('styles')
    <link rel="stylesheet" href="{{ asset('css/admin-dashboard.css') }}">
@endpush

@php
    $actions = [
        ['Manage Categories', 'tags', 'admin.categories.index'],
        ['Manage Products', 'box-seam', 'admin.products.index'],
        ['Manage Orders', 'receipt', 'admin.orders.index'],
    ];
@endphp

@section('topbar-description')
    <p class="dashboard-description">A quick overview of your store, orders, and daily tasks.</p>
@endsection

@section('topbar-end')
    <div class="dashboard-header-tools">
        <details class="dashboard-quick-actions" name="dashboard-tools">
            <summary class="dashboard-tool"><i class="bi bi-lightning-charge" aria-hidden="true"></i> Quick Actions</summary>
            <nav class="dashboard-tool-panel" aria-label="Quick Actions">
                @foreach ($actions as [$label, $icon, $route])
                    @if (Route::has($route))
                        <a href="{{ route($route) }}"><i class="bi bi-{{ $icon }}" aria-hidden="true"></i> {{ $label }}</a>
                    @endif
                @endforeach
            </nav>
        </details>
        <details name="dashboard-tools" @if ($errors->any()) open @endif>
            <summary class="dashboard-tool">
                <i class="bi bi-calendar3" aria-hidden="true"></i>
                <span>Filter: {{ $periods[$period] }}</span>
                <i class="bi bi-chevron-down" aria-hidden="true"></i>
            </summary>
            <form action="{{ route('admin.dashboard') }}" method="GET" class="dashboard-tool-panel dashboard-revenue-filter-form" data-dashboard-filter>
                <fieldset class="dashboard-period-options">
                    <legend>Reporting period</legend>
                    @foreach ($periods as $key => $label)
                        <label>
                            <input type="radio" name="period" value="{{ $key }}" @checked((string) $key === old('period', $period))>
                            {{ $label }}
                        </label>
                    @endforeach
                </fieldset>
                <div class="dashboard-custom-dates" data-custom-dates>
                    <label for="report-start">Start date</label>
                    <input id="report-start" name="start" type="date" value="{{ old('start', $start->toDateString()) }}" max="{{ $today->toDateString() }}" required>
                    <label for="report-end">End date</label>
                    <input id="report-end" name="end" type="date" value="{{ old('end', $end->toDateString()) }}" max="{{ $today->toDateString() }}" required>
                </div>
                @if ($errors->any())
                    <p class="dashboard-filter-error" role="alert">{{ $errors->first() }}</p>
                @endif
                <p class="dashboard-filter-error" role="alert" data-calendar-error hidden></p>
                <button type="submit">Apply Filter</button>
            </form>
        </details>
    </div>
@endsection

@section('content')
    <div class="dashboard">
        <dl class="dashboard-metrics" aria-label="Store performance for the selected period">
            @foreach ($dashboardMetrics as [$label, $value, $icon, $description])
                <div class="dashboard-card dashboard-metric">
                    <dt>{{ $label }}</dt>
                    <dd>{{ $value }}</dd>
                    <dd class="dashboard-metric-description">{{ $description }}</dd>
                    <i class="bi bi-{{ $icon }} dashboard-icon" aria-hidden="true"></i>
                </div>
            @endforeach
        </dl>

        <div class="dashboard-grid">
            <section class="dashboard-card dashboard-revenue" aria-labelledby="revenue-title">
                <header class="dashboard-card-heading">
                    <div>
                        <h2 id="revenue-title">Overview</h2>
                        <p>{{ $start->format('d M Y') }} – {{ $end->format('d M Y') }}</p>
                    </div>
                    <div class="dashboard-metric-switch" role="group" aria-label="Chart metric">
                        <button type="button" data-chart-metric="revenue" aria-pressed="true">Revenue</button>
                        <button type="button" data-chart-metric="orders" aria-pressed="false">Orders</button>
                        <button type="button" data-chart-metric="profit" aria-pressed="false">Profit</button>
                    </div>
                </header>
                <p class="dashboard-revenue-total" data-chart-total data-orders="{{ array_sum($statusCounts) }}">{{ number_format($revenueTotal, 2) }} <small>JOD</small></p>
                <p class="dashboard-chart-note" data-chart-note>Delivered orders by order date, including delivery fees.</p>

                <div class="dashboard-chart" data-revenue-chart>
                    <p class="dashboard-chart-empty" data-chart-empty hidden>Profit needs recorded product costs.</p>
                    <svg role="group" aria-label="Revenue trend in JOD"></svg>
                    <ul class="dashboard-chart-values" aria-label="Revenue by date range in JOD">
                        @foreach ($chart as $bucket)
                            <li data-cents="{{ $bucket['cents'] }}" data-label="{{ $bucket['date'] }}" data-axis="{{ $bucket['axis'] }}" data-orders="{{ $bucket['orders'] }}">
                                {{ $bucket['date'] }}: {{ number_format($bucket['cents'] / 100, 2) }} JOD
                            </li>
                        @endforeach
                    </ul>
                </div>
            </section>

            <section class="dashboard-card" aria-labelledby="operations-title">
                <header class="dashboard-card-heading">
                    <div><h2 id="operations-title">Orders &amp; Inventory</h2><p>Orders by period · current stock</p></div>
                    <i class="bi bi-boxes dashboard-icon" aria-hidden="true"></i>
                </header>
                <div class="dashboard-table-wrap" role="region" aria-labelledby="operations-title" tabindex="0">
                    <table class="dashboard-table">
                        <thead><tr><th scope="col">Order status</th><th scope="col" class="dashboard-number">Orders</th></tr></thead>
                        <tbody>
                            @foreach ($statusCounts as $status => $count)
                                <tr>
                                    <th scope="row"><span class="dashboard-status dashboard-status--{{ $status }}">{{ ucfirst($status) }}</span></th>
                                    <td class="dashboard-number">{{ number_format($count) }}</td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                    <table class="dashboard-table">
                        <thead><tr><th scope="col">Inventory</th><th scope="col" class="dashboard-number">Products</th></tr></thead>
                        <tbody>
                            <tr><th scope="row">Low stock (1–5 units)</th><td class="dashboard-number">{{ number_format($lowStock) }}</td></tr>
                            <tr><th scope="row">Out of stock</th><td class="dashboard-number">{{ number_format($outOfStock) }}</td></tr>
                        </tbody>
                    </table>
                </div>
            </section>

            <section class="dashboard-card" aria-labelledby="recent-orders-title">
                <header class="dashboard-card-heading dashboard-recent-heading">
                    <div><h2 id="recent-orders-title">Recent Orders</h2><p>Latest orders across all dates</p></div>
                    <a class="dashboard-tool" href="{{ route('admin.orders.index') }}">
                        View all orders <i class="bi bi-arrow-up-right" aria-hidden="true"></i>
                    </a>
                </header>
                <div class="dashboard-table-wrap" role="region" aria-labelledby="recent-orders-title" tabindex="0">
                    <table class="dashboard-table dashboard-recent-table">
                        <thead>
                            <tr><th scope="col">Customer</th><th scope="col">Order ID</th><th scope="col">Product</th><th scope="col">Status</th><th scope="col" class="dashboard-number">Amount</th></tr>
                        </thead>
                        <tbody>
                            @forelse ($recentOrders as $order)
                                @php($customer = $order->user?->name ?? $order->recipient_name)
                                <tr>
                                    <th scope="row">
                                        <div class="dashboard-customer">
                                            <span class="dashboard-customer-avatar" aria-hidden="true">{{ \Illuminate\Support\Str::upper(\Illuminate\Support\Str::substr($customer, 0, 1)) }}</span>
                                            <div>{{ $customer }}<small>{{ $order->user?->email }}</small></div>
                                        </div>
                                    </th>
                                    <td class="dashboard-nowrap">#GC-{{ $order->id }}</td>
                                    <td>
                                        {{ $order->items->first()?->product_name ?? '—' }}
                                        @if ($order->items_count > 1)<small>+{{ $order->items_count - 1 }} more</small>@endif
                                    </td>
                                    <td><span class="dashboard-status dashboard-status--{{ $order->status }}">{{ ucfirst($order->status) }}</span></td>
                                    <td class="dashboard-number dashboard-nowrap"><strong>{{ number_format($order->total, 2) }}</strong> JOD</td>
                                </tr>
                            @empty
                                <tr><td colspan="5">No orders yet.</td></tr>
                            @endforelse
                        </tbody>
                    </table>
                </div>
            </section>

            <section class="dashboard-card" aria-labelledby="recent-activity-title">
                <header class="dashboard-card-heading">
                    <div><h2 id="recent-activity-title">Recent Activity</h2><p>Latest orders, registrations, and reviews</p></div>
                    <i class="bi bi-activity dashboard-icon" aria-hidden="true"></i>
                </header>
                <ul class="dashboard-activity" role="list">
                    @forelse ($activity as $event)
                        <li>
                            <i class="bi bi-{{ $event['icon'] }} dashboard-icon dashboard-event-{{ $event['type'] }}" aria-hidden="true"></i>
                            <div>
                                <strong>{{ $event['title'] }}</strong>
                                <p>{{ $event['detail'] }}</p>
                                <time datetime="{{ $event['date']->toAtomString() }}">{{ $event['date']->diffForHumans() }}</time>
                            </div>
                        </li>
                    @empty
                        <li>No store activity yet.</li>
                    @endforelse
                </ul>
            </section>

            <div class="dashboard-catalog-grid">
                <section class="dashboard-card" aria-labelledby="category-sales-title">
                    <header class="dashboard-card-heading">
                        <div><h2 id="category-sales-title">Sales by Category</h2><p>Item revenue in period · delivered orders only</p></div>
                        <i class="bi bi-tags dashboard-icon" aria-hidden="true"></i>
                    </header>
                    <ul class="dashboard-insight-list" role="list">
                        @forelse ($categorySales as $category)
                            <li>
                                <div class="dashboard-insight-row">
                                    <span>{{ $category->name }}</span>
                                    <strong>{{ number_format($category->revenue, 2) }} JOD</strong>
                                </div>
                                <meter class="dashboard-category-meter" min="0" max="{{ $peakCategorySales > 0 ? $peakCategorySales : 1 }}" value="{{ $category->revenue }}" aria-hidden="true"></meter>
                            </li>
                        @empty
                            <li>No delivered sales in this period.</li>
                        @endforelse
                    </ul>
                </section>

                <section class="dashboard-card" aria-labelledby="wishlisted-title">
                    <header class="dashboard-card-heading">
                        <div><h2 id="wishlisted-title">Most Wishlisted</h2><p>Top 3 products by current wishlist saves</p></div>
                        <i class="bi bi-heart dashboard-icon" aria-hidden="true"></i>
                    </header>
                    <ul class="dashboard-insight-list" role="list">
                        @forelse ($mostWishlisted as $product)
                            <li class="dashboard-insight-row">
                                <span>{{ $product->name }}</span>
                                <strong>{{ number_format($product->customers) }} {{ $product->customers == 1 ? 'customer' : 'customers' }}</strong>
                            </li>
                        @empty
                            <li>No products saved to wishlists yet.</li>
                        @endforelse
                    </ul>
                </section>
            </div>
        </div>
    </div>
@endsection

@push('scripts')
    <script src="{{ asset('js/admin-dashboard.js') }}" defer></script>
@endpush
