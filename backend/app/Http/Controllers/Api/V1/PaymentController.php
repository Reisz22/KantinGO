<?php

namespace App\Http\Controllers\Api\V1;

use App\Contracts\PaymentGateway;
use App\Events\PaymentPaid;
use App\Http\Controllers\Controller;
use App\Http\Resources\PaymentResource;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Warung;
use App\Services\Audit\AuditLogger;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class PaymentController extends Controller
{
    public function pay(Request $request, Order $order, PaymentGateway $gateway): JsonResponse
    {
        Gate::authorize('pay', $order);

        return $this->executeSafely('payment.pay', function () use ($order, $gateway) {
            try {
                $result = DB::transaction(function () use ($order, $gateway) {
                    $lockedOrder = Order::where('id', $order->id)->lockForUpdate()->firstOrFail();

                    if ($lockedOrder->status !== Order::STATUS_MENUNGGU_PEMBAYARAN) {
                        return ['error' => 'Pesanan tidak dalam status menunggu pembayaran.', 'status' => 422];
                    }

                    Payment::where('order_id', $lockedOrder->id)
                        ->where('status', Payment::STATUS_PENDING)
                        ->where('expires_at', '<=', now())
                        ->update(['status' => Payment::STATUS_EXPIRED]);

                    $activePayment = Payment::where('order_id', $lockedOrder->id)
                        ->where('status', Payment::STATUS_PENDING)
                        ->where('expires_at', '>', now())
                        ->lockForUpdate()
                        ->first();

                    if ($activePayment) {
                        return ['payment' => $activePayment, 'created' => false];
                    }

                    $payment = $gateway->createPayment($lockedOrder);

                    return ['payment' => $payment, 'created' => true];
                });
            } catch (QueryException $e) {
                if ($this->isUniqueConstraintViolation($e)) {
                    $existingPayment = Payment::where('order_id', $order->id)
                        ->where('status', Payment::STATUS_PENDING)
                        ->where('expires_at', '>', now())
                        ->latest('id')
                        ->first();

                    if ($existingPayment) {
                        return response()->json([
                            'success' => true,
                            'message' => 'Pembayaran aktif sudah tersedia.',
                            'data' => new PaymentResource($existingPayment),
                        ], 200);
                    }
                }

                throw $e;
            }

            if (isset($result['error'])) {
                return response()->json([
                    'success' => false,
                    'message' => $result['error'],
                ], $result['status']);
            }

            return response()->json([
                'success' => true,
                'message' => $result['created'] ? 'Pembayaran berhasil dibuat.' : 'Pembayaran aktif sudah tersedia.',
                'data' => new PaymentResource($result['payment']),
            ], $result['created'] ? 201 : 200);
        }, [
            'order_id' => $order->id,
            'user_id' => $request->user()?->id,
        ]);
    }

    public function status(Request $request, Order $order): JsonResponse
    {
        Gate::authorize('viewPayment', $order);

        return $this->executeSafely('payment.status', function () use ($order) {
            $payment = $order->payments()->latest('id')->first();

            if (! $payment) {
                return response()->json([
                    'success' => false,
                    'message' => 'Pembayaran belum ditemukan untuk pesanan ini.',
                ], 404);
            }

            return response()->json([
                'success' => true,
                'message' => 'Status pembayaran berhasil diambil.',
                'data' => new PaymentResource($payment),
            ]);
        }, [
            'order_id' => $order->id,
            'user_id' => $request->user()?->id,
        ]);
    }

    public function simulateShow(Request $request, string $code): JsonResponse
    {
        return $this->executeSafely('payment.simulateShow', function () use ($code) {
            $payment = Payment::where('code', $code)->first();

            if (! $payment) {
                return response()->json([
                    'success' => false,
                    'message' => 'Data pembayaran tidak ditemukan.',
                ], 404);
            }

            $order = Order::find($payment->order_id);
            $warung = $order ? Warung::find($order->warung_id) : null;
            $expiresAt = $payment->expires_at ? Carbon::parse($payment->expires_at) : null;
            $paidAt = $payment->paid_at ? Carbon::parse($payment->paid_at) : null;

            $isExpired = $payment->status === Payment::STATUS_EXPIRED
                || ($payment->status === Payment::STATUS_PENDING && $expiresAt !== null && $expiresAt->isPast());

            return response()->json([
                'success' => true,
                'message' => 'Detail simulasi pembayaran berhasil diambil.',
                'data' => [
                    'code' => $payment->code,
                    'warung_name' => $warung?->name,
                    'amount' => $payment->amount,
                    'status' => $isExpired && $payment->status === Payment::STATUS_PENDING ? Payment::STATUS_EXPIRED : $payment->status,
                    'expired' => $isExpired,
                    'expires_at' => $expiresAt?->toIso8601String(),
                    'paid_at' => $paidAt?->toIso8601String(),
                ],
            ]);
        }, [
            'user_id' => $request->user()?->id,
        ]);
    }

    public function simulatePay(Request $request, string $code): JsonResponse
    {
        if (! config('payment.simulator_enabled')) {
            return response()->json([
                'success' => false,
                'message' => 'Simulator pembayaran sedang dinonaktifkan.',
            ], 403);
        }

        return $this->executeSafely('payment.simulatePay', function () use ($code) {
            $result = DB::transaction(function () use ($code) {
                $payment = Payment::where('code', $code)->lockForUpdate()->first();

                if (! $payment) {
                    return ['error' => 'Data pembayaran tidak ditemukan.', 'status' => 404];
                }

                if ($payment->status !== Payment::STATUS_PENDING) {
                    return ['error' => 'Pembayaran sudah diproses atau tidak lagi berlaku.', 'status' => 422];
                }

                if ($payment->expires_at !== null && Carbon::parse($payment->expires_at)->isPast()) {
                    $payment->status = Payment::STATUS_EXPIRED;
                    $payment->save();

                    return ['error' => 'Pembayaran telah kedaluwarsa.', 'status' => 422];
                }

                $order = Order::where('id', $payment->order_id)->lockForUpdate()->firstOrFail();

                if ($order->status !== Order::STATUS_MENUNGGU_PEMBAYARAN) {
                    return ['error' => 'Status pesanan tidak valid untuk pembayaran.', 'status' => 422];
                }

                $payment->status = Payment::STATUS_PAID;
                $payment->paid_at = now();
                $payment->reference = 'SIM-'.strtoupper(bin2hex(random_bytes(8)));
                $payment->save();

                $order->status = Order::STATUS_DIPROSES;
                $order->save();

                PaymentPaid::dispatch($payment);
                AuditLogger::log($order->user_id, 'payment.paid', Payment::class, $payment->id, [
                    'order_id' => $order->id,
                    'amount' => $payment->amount,
                ]);

                return ['payment' => $payment, 'order' => $order];
            });

            if (isset($result['error'])) {
                return response()->json([
                    'success' => false,
                    'message' => $result['error'],
                ], $result['status']);
            }

            return response()->json([
                'success' => true,
                'message' => 'Pembayaran berhasil dikonfirmasi.',
                'data' => [
                    'payment' => new PaymentResource($result['payment']),
                    'order_status' => $result['order']->status,
                ],
            ]);
        }, [
            'user_id' => $request->user()?->id,
        ]);
    }

    private function isUniqueConstraintViolation(QueryException $e): bool
    {
        $sqlState = (string) ($e->errorInfo[0] ?? $e->getCode());

        return in_array($sqlState, ['23000', '23505'], true);
    }
}
