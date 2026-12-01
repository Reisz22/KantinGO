<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class PublicCacheControl
{
    public function handle(Request $request, Closure $next, string $mode = 'public'): Response
    {
        $response = $next($request);

        if ($request->isMethod('GET') && $response->getStatusCode() === 200) {
            if ($mode === 'vary-auth') {
                $response->headers->set('Vary', 'Authorization');

                if ($request->bearerToken() || $request->hasHeader('Authorization')) {
                    $response->headers->set('Cache-Control', 'no-store');

                    return $response;
                }
            }

            $response->headers->set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
        }

        return $response;
    }
}
