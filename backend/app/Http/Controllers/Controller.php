<?php

namespace App\Http\Controllers;

use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

abstract class Controller
{
    /**
     * Execute an order/payment controller action and log unexpected exceptions
     * with safe context (order_id, user_id) while returning a generic 500 JSON response.
     *
     * @param  array{order_id?: int|string|null, user_id?: int|string|null}  $context
     */
    protected function executeSafely(string $action, callable $callback, array $context = []): JsonResponse
    {
        try {
            return $callback();
        } catch (
            ValidationException
            |AuthorizationException
            |AuthenticationException
            |ModelNotFoundException
            |HttpExceptionInterface $e
        ) {
            throw $e;
        } catch (\Throwable $e) {
            Log::error("Unexpected error during {$action}", [
                'order_id' => $context['order_id'] ?? null,
                'user_id' => $context['user_id'] ?? null,
                'exception' => $e::class,
                'message' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Terjadi kesalahan pada server.',
            ], 500);
        }
    }
}
