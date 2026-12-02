<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AddEtag
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if (! $request->isMethod('GET') || $response->getStatusCode() !== 200) {
            return $response;
        }

        $content = $response->getContent();

        if ($content === false || $content === '') {
            return $response;
        }

        $etag = '"'.hash('sha256', $content).'"';

        $response->headers->set('ETag', $etag);
        $response->headers->set('Vary', 'Authorization');

        $ifNoneMatch = (string) $request->headers->get('If-None-Match', '');

        if ($ifNoneMatch !== '') {
            $candidates = array_map('trim', explode(',', $ifNoneMatch));

            if (in_array('*', $candidates, true)
                || in_array($etag, $candidates, true)
                || in_array('W/'.$etag, $candidates, true)) {
                $response->setNotModified();
            }
        }

        return $response;
    }
}
