<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Review;
use App\Models\User;
use App\Models\WishlistItem;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class DashboardController extends Controller
{
    public function __invoke(Request $request): View|RedirectResponse|JsonResponse
    {
        $today = CarbonImmutable::today('Asia/Amman');
        $periods = [
            'today' => 'Today',
            '7' => 'Last 7 days',
            '30' => 'Last 30 days',
            'month' => 'This month',
            'year' => 'This year',
            'custom' => 'Custom range',
        ];
        $validator = Validator::make($request->query(), [
            'period' => ['sometimes', Rule::in(array_keys($periods))],
            'start' => ['exclude_unless:period,custom', 'required', 'date_format:Y-m-d'],
            'end' => ['exclude_unless:period,custom', 'required', 'date_format:Y-m-d', 'after_or_equal:start', 'before_or_equal:'.$today->toDateString()],
        ]);

        if ($validator->fails()) {
            if ($request->expectsJson()) {
                return response()->json(['message' => $validator->errors()->first()], 422);
            }

            return to_route('admin.dashboard')->withErrors($validator)->withInput();
        }

        $query = $validator->validated();
        $period = (string) ($query['period'] ?? '7');
        $start = match ($period) {
            'today' => $today,
            '30' => $today->subDays(29),
            'month' => $today->startOfMonth(),
            'year' => $today->startOfYear(),
            'custom' => CarbonImmutable::parse($query['start'], $today->timezone),
            default => $today->subDays(6),
        };
        $end = $period === 'custom' ? CarbonImmutable::parse($query['end'], $today->timezone) : $today;
        $length = (int) $start->diffInDays($end) + 1;
        if ($length > 366) {
            $message = 'Choose a range of up to 366 days.';
            if ($request->expectsJson()) {
                return response()->json(['message' => $message], 422);
            }

            return to_route('admin.dashboard')->withErrors(['end' => $message])->withInput();
        }

        $daily = [];
        for ($day = $start; $day <= $end; $day = $day->addDay()) {
            $daily[$day->toDateString()] = ['date' => $day, 'cents' => 0, 'orders' => 0, 'profit' => 0, 'known' => 0, 'missing' => 0];
        }

        $rangeOrders = Order::query()
            ->where('orders.created_at', '>=', $start->utc())
            ->where('orders.created_at', '<', $end->addDay()->utc());

        $orders = (clone $rangeOrders)
            ->select(['total', 'created_at', 'status'])
            ->cursor();

        foreach ($orders as $order) {
            $key = $order->created_at->copy()->timezone($today->timezone)->toDateString();
            $daily[$key]['orders']++;
            if ($order->status === 'delivered') {
                $daily[$key]['cents'] += (int) round((float) $order->total * 100);
            }
        }

        // Use the sale-time costs, even if the product has since been edited.
        $sales = (clone $rangeOrders)->where('orders.status', 'delivered')
            ->join('order_items', 'order_items.order_id', '=', 'orders.id')
            ->select(['orders.created_at', 'order_items.unit_price', 'order_items.unit_cost', 'order_items.quantity'])
            ->cursor();
        foreach ($sales as $sale) {
            $key = $sale->created_at->copy()->timezone($today->timezone)->toDateString();
            if ($sale->unit_cost === null) {
                $daily[$key]['missing'] += $sale->quantity;
                continue;
            }
            $daily[$key]['known'] += $sale->quantity;
            $margin = (int) round($sale->unit_price * 100) - (int) round($sale->unit_cost * 100);
            $daily[$key]['profit'] += $margin * $sale->quantity;
        }

        $buckets = $period === 'year'
            ? collect($daily)->groupBy(fn ($day) => $day['date']->format('Y-m'))->map->all()
            : array_chunk($daily, (int) ceil($length / 7));
        $chart = [];
        foreach ($buckets as $days) {
            $first = $days[0]['date'];
            $last = $days[array_key_last($days)]['date'];
            $chart[] = [
                'label' => count($days) === 1 ? $first->format('D') : $first->format('d').'–'.$last->format('d'),
                'date' => count($days) === 1 ? $first->format('d M') : $first->format('d M').' – '.$last->format('d M'),
                'axis' => $period === 'year' ? $first->format('M') : $first->format('d M'),
                'cents' => array_sum(array_column($days, 'cents')),
                'profitCents' => array_sum(array_column($days, 'profit')),
                'orders' => array_sum(array_column($days, 'orders')),
            ];
        }

        $revenueTotal = array_sum(array_column($daily, 'cents')) / 100;

        $deliveredItems = OrderItem::query()
            ->join('products', 'products.id', '=', 'order_items.product_id')
            ->whereIn('order_items.order_id', (clone $rangeOrders)->where('status', 'delivered')->select('orders.id'));

        $recentOrders = Order::query()
            ->with(['user:id,name,email', 'items' => fn ($query) => $query->select('id', 'order_id', 'product_name')->orderBy('id')->limit(1)])
            ->withCount('items')
            ->latest()->orderByDesc('id')->limit(5)->get();

        $activity = $recentOrders->map(fn ($order) => [
            'title' => 'New order placed',
            'detail' => ($order->user?->name ?? $order->recipient_name).' placed order #GC-'.$order->id,
            'icon' => 'bag', 'type' => 'order', 'date' => $order->created_at,
        ])->toBase()->concat(
            User::where('role', 'user')->latest()->orderByDesc('id')->limit(5)->get(['name', 'created_at'])->map(fn ($user) => [
                'title' => 'New customer registered',
                'detail' => $user->name.' created an account',
                'icon' => 'person-plus', 'type' => 'customer', 'date' => $user->created_at,
            ])
        )->concat(
            Review::with(['product:id,name'])->latest()->orderByDesc('id')->limit(5)->get()->map(fn ($review) => [
                'title' => $review->rating.'-star review received',
                'detail' => $review->product?->name ?? 'Product review',
                'icon' => 'star', 'type' => 'review', 'date' => $review->created_at,
            ])
        )->filter(fn ($event) => $event['date'])->sortByDesc('date')->take(5);

        $categorySales = $deliveredItems
            ->join('categories', 'categories.id', '=', 'products.category_id')
            ->select('categories.name')
            ->selectRaw('SUM(order_items.quantity * order_items.unit_price) as revenue')
            ->groupBy('categories.id', 'categories.name')
            ->orderByDesc('revenue')->orderBy('categories.name')->get();
        $peakCategorySales = (float) $categorySales->max('revenue');

        $mostWishlisted = WishlistItem::query()
            ->join('products', 'products.id', '=', 'wishlist_items.product_id')
            ->join('wishlists', 'wishlists.id', '=', 'wishlist_items.wishlist_id')
            ->select('products.name')
            ->selectRaw('COUNT(DISTINCT wishlists.user_id) as customers')
            ->groupBy('products.id', 'products.name')
            ->orderByDesc('customers')->orderBy('products.name')->orderBy('products.id')
            ->limit(3)->get();

        $statusCounts = array_replace(
            array_fill_keys(['pending', 'processing', 'shipped', 'delivered', 'cancelled'], 0),
            (clone $rangeOrders)->select('status')->selectRaw('COUNT(*) as total')->groupBy('status')->pluck('total', 'status')->all(),
        );

        $orderingCustomers = $rangeOrders->where('status', '<>', 'cancelled')->distinct()->count('user_id');
        $deliveredCount = (int) $statusCounts['delivered'];
        $averageOrderValue = $deliveredCount > 0 ? $revenueTotal / $deliveredCount : 0;

        $dashboardMetrics = [
            ['Total Revenue', number_format($revenueTotal, 2).' JOD', 'cash-stack', 'Revenue from delivered orders'],
            ['Total Orders', number_format(array_sum($statusCounts)), 'bag', 'Orders placed in the selected period'],
            ['Customers Who Ordered', number_format($orderingCustomers), 'people', 'Unique customers, excluding cancelled orders'],
            ['Average Order Value', number_format($averageOrderValue, 2).' JOD', 'cash', 'Average total per delivered order'],
        ];

        $activeProducts = Product::query()->where('is_active', true);
        $lowStock = (clone $activeProducts)->whereBetween('stock', [1, 5])->count();
        $outOfStock = $activeProducts->where('stock', 0)->count();

        if ($request->expectsJson()) {
            return response()->json([
                'period' => $period,
                'start' => $start->toDateString(),
                'end' => $end->toDateString(),
                'today' => $today->toDateString(),
                'range' => $start->format('d M Y').' – '.$end->format('d M Y'),
                'chart' => $chart,
                'costedUnits' => array_sum(array_column($daily, 'known')),
                'missingCostUnits' => array_sum(array_column($daily, 'missing')),
                'metrics' => $dashboardMetrics,
                'revenue' => $revenueTotal,
                'orders' => array_sum($statusCounts),
                'statusCounts' => $statusCounts,
                'lowStock' => $lowStock,
                'outOfStock' => $outOfStock,
                'recentOrders' => $recentOrders->map(fn ($order) => [
                    'id' => $order->id,
                    'customer' => $order->user?->name ?? $order->recipient_name,
                    'email' => $order->user?->email,
                    'product' => $order->items->first()?->product_name,
                    'extraItems' => max(0, $order->items_count - 1),
                    'status' => $order->status,
                    'total' => $order->total,
                ]),
                'activity' => $activity->values()->map(fn ($event) => [
                    ...$event,
                    'date' => $event['date']->toAtomString(),
                    'time' => $event['date']->diffForHumans(),
                ]),
                'categorySales' => $categorySales,
                'peakCategorySales' => $peakCategorySales,
                'mostWishlisted' => $mostWishlisted,
            ])->header('Cache-Control', 'no-store');
        }

        return view('admin.dashboard', compact(
            'today', 'periods', 'period', 'start', 'end', 'length', 'chart', 'revenueTotal',
            'dashboardMetrics', 'recentOrders', 'activity', 'categorySales', 'peakCategorySales', 'mostWishlisted', 'statusCounts', 'lowStock', 'outOfStock',
        ));
    }
}
