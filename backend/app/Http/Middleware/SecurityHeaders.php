<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('X-Frame-Options', 'DENY');
        $response->headers->set('Referrer-Policy', 'no-referrer');
        $response->headers->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()');

        if (app()->isProduction()) {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
        }

        if ($request->is(
            'api/v1/auth', 'api/v1/auth/*', 'api/auth', 'api/auth/*',
            'api/v1/me', 'api/v1/me/*',
            'api/v1/orders', 'api/v1/orders/*',
            'api/v1/payments', 'api/v1/payments/*',
            'api/v1/vouchers', 'api/v1/vouchers/*',
            'api/v1/notifications', 'api/v1/notifications/*',
            'api/v1/reviews', 'api/v1/reviews/*',
            'api/v1/partner', 'api/v1/partner/*',
            'api/v1/admin', 'api/v1/admin/*'
        )) {
            $response->headers->set('Cache-Control', 'no-store');
        }

        return $response;
    }
}
