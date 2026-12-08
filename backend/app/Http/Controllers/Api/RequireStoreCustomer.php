<?php

namespace App\Http\Controllers\Api;

use Closure;
use Illuminate\Http\Request;

class RequireStoreCustomer
{
    public function handle(Request $request, Closure $next)
    {
        abort_unless($request->user()?->role === 'user' && $request->user()->is_active, 403);

        return $next($request);
    }
}
