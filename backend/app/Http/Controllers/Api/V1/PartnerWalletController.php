<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Partner\StoreWithdrawalRequest;
use App\Http\Requests\Partner\UpdateBankAccountRequest;
use App\Http\Resources\WalletTransactionResource;
use App\Http\Resources\WithdrawalResource;
use App\Models\Order;
use App\Models\PartnerBankAccount;
use App\Models\Wallet;
use App\Models\Warung;
use App\Models\Withdrawal;
use App\Services\Audit\AuditLogger;
use App\Services\Wallet\WalletService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class PartnerWalletController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        Gate::authorize('managePartner', Wallet::class);

        $user = $request->user();
        $wallet = Wallet::where('type', Wallet::TYPE_PARTNER)
            ->where('user_id', $user->id)
            ->first();

        $bankAccount = PartnerBankAccount::where('user_id', $user->id)->first();
        $perPage = min((int) $request->input('per_page', 15), 50);

        $transactions = $wallet
            ? $wallet->transactions()->latest('id')->paginate($perPage)
            : null;

        return response()->json([
            'success' => true,
            'message' => 'Data dompet mitra berhasil diambil.',
            'data' => [
                'pending_balance' => $wallet ? $wallet->pending_balance : 0,
                'available_balance' => $wallet ? $wallet->available_balance : 0,
                'bank_account' => $bankAccount ? [
                    'bank_name' => $bankAccount->bank_name,
                    'account_holder' => $bankAccount->account_holder,
                    'account_number_masked' => $bankAccount->maskedAccountNumber(),
                ] : null,
                'transactions' => $transactions ? WalletTransactionResource::collection($transactions->items()) : [],
            ],
            'meta' => [
                'current_page' => $transactions?->currentPage() ?? 1,
                'last_page' => $transactions?->lastPage() ?? 1,
                'per_page' => $transactions?->perPage() ?? $perPage,
                'total' => $transactions?->total() ?? 0,
            ],
        ]);
    }

    public function updateBankAccount(UpdateBankAccountRequest $request): JsonResponse
    {
        Gate::authorize('managePartner', Wallet::class);

        $user = $request->user();
        $validated = $request->validated();

        $bankAccount = PartnerBankAccount::updateOrCreate(
            ['user_id' => $user->id],
            [
                'bank_name' => $validated['bank_name'],
                'account_holder' => $validated['account_holder'],
                'account_number' => $validated['account_number'],
            ]
        );

        AuditLogger::log($user->id, 'bank_account.updated', PartnerBankAccount::class, $bankAccount->id, [
            'bank_name' => $bankAccount->bank_name,
            'account_number_masked' => $bankAccount->maskedAccountNumber(),
        ], $request);

        return response()->json([
            'success' => true,
            'message' => 'Rekening bank berhasil disimpan.',
            'data' => [
                'bank_name' => $bankAccount->bank_name,
                'account_holder' => $bankAccount->account_holder,
                'account_number_masked' => $bankAccount->maskedAccountNumber(),
            ],
        ]);
    }

    public function withdraw(StoreWithdrawalRequest $request, WalletService $walletService): JsonResponse
    {
        Gate::authorize('managePartner', Wallet::class);

        $result = $walletService->withdraw(
            $request->user(),
            (int) $request->validated('amount'),
            $request->header('Idempotency-Key')
        );

        if ($result['created']) {
            AuditLogger::log(
                $request->user()->id,
                'withdrawal.created',
                Withdrawal::class,
                $result['withdrawal']->id,
                [
                    'amount' => $result['withdrawal']->amount,
                    'reference' => $result['withdrawal']->reference,
                ],
                $request
            );
        }

        return response()->json([
            'success' => true,
            'message' => $result['created'] ? 'Penarikan dana berhasil diproses.' : 'Penarikan dana sudah diproses sebelumnya.',
            'data' => new WithdrawalResource($result['withdrawal']),
        ], $result['created'] ? 201 : 200);
    }

    public function withdrawals(Request $request): JsonResponse
    {
        Gate::authorize('managePartner', Wallet::class);

        $perPage = min((int) $request->input('per_page', 15), 50);
        $withdrawals = Withdrawal::where('user_id', $request->user()->id)
            ->latest('id')
            ->paginate($perPage);

        return response()->json([
            'success' => true,
            'message' => 'Riwayat penarikan dana berhasil diambil.',
            'data' => WithdrawalResource::collection($withdrawals->items()),
            'meta' => [
                'current_page' => $withdrawals->currentPage(),
                'last_page' => $withdrawals->lastPage(),
                'per_page' => $withdrawals->perPage(),
                'total' => $withdrawals->total(),
            ],
        ]);
    }

    public function monthlyRecap(Request $request): JsonResponse
    {
        Gate::authorize('managePartner', Wallet::class);

        $validated = $request->validate([
            'year' => ['nullable', 'integer', 'min:2020', 'max:2100'],
        ]);

        $year = (int) ($validated['year'] ?? now()->year);
        $user = $request->user();
        $warung = Warung::where('owner_id', $user->id)->firstOrFail();

        $startOfYear = Carbon::create($year, 1, 1, 0, 0, 0);
        $endOfYear = Carbon::create($year, 12, 31, 23, 59, 59);

        $labels = [
            1 => 'Jan',
            2 => 'Feb',
            3 => 'Mar',
            4 => 'Apr',
            5 => 'Mei',
            6 => 'Jun',
            7 => 'Jul',
            8 => 'Agu',
            9 => 'Sep',
            10 => 'Okt',
            11 => 'Nov',
            12 => 'Des',
        ];

        $months = [];
        for ($m = 1; $m <= 12; $m++) {
            $months[$m] = [
                'month' => sprintf('%04d-%02d', $year, $m),
                'label' => $labels[$m],
                'net_income' => 0,
                'pending_income' => 0,
                'withdrawn_amount' => 0,
                'total_orders' => 0,
            ];
        }

        $completedOrders = Order::where('warung_id', $warung->id)
            ->where('status', Order::STATUS_SELESAI)
            ->where(function ($q) use ($startOfYear, $endOfYear) {
                $q->whereBetween('completed_at', [$startOfYear, $endOfYear])
                    ->orWhere(function ($q2) use ($startOfYear, $endOfYear) {
                        $q2->whereNull('completed_at')
                            ->whereBetween('created_at', [$startOfYear, $endOfYear]);
                    });
            })
            ->get(['subtotal', 'discount', 'completed_at', 'created_at']);

        foreach ($completedOrders as $order) {
            $dt = $order->completed_at ?? $order->created_at;
            $m = (int) $dt->format('n');
            $partnerShare = max(0, (int) $order->subtotal - (int) $order->discount);
            $months[$m]['net_income'] += $partnerShare;
            $months[$m]['total_orders'] += 1;
        }

        $pendingOrders = Order::where('warung_id', $warung->id)
            ->whereIn('status', [Order::STATUS_DIPROSES, Order::STATUS_SIAP])
            ->whereBetween('created_at', [$startOfYear, $endOfYear])
            ->get(['subtotal', 'discount', 'created_at']);

        foreach ($pendingOrders as $order) {
            $m = (int) $order->created_at->format('n');
            $partnerShare = max(0, (int) $order->subtotal - (int) $order->discount);
            $months[$m]['pending_income'] += $partnerShare;
        }

        $withdrawals = Withdrawal::where('user_id', $user->id)
            ->where('status', Withdrawal::STATUS_SUCCESS)
            ->whereBetween('created_at', [$startOfYear, $endOfYear])
            ->get(['amount', 'created_at']);

        foreach ($withdrawals as $withdrawal) {
            $m = (int) $withdrawal->created_at->format('n');
            $months[$m]['withdrawn_amount'] += (int) $withdrawal->amount;
        }

        $totalNetIncome = array_sum(array_column($months, 'net_income'));
        $totalPendingIncome = array_sum(array_column($months, 'pending_income'));
        $totalWithdrawnAmount = array_sum(array_column($months, 'withdrawn_amount'));
        $totalOrders = array_sum(array_column($months, 'total_orders'));
        $averagePerOrder = $totalOrders > 0 ? (int) round($totalNetIncome / $totalOrders) : 0;

        return response()->json([
            'success' => true,
            'message' => 'Rekap keuangan bulanan berhasil diambil.',
            'data' => [
                'year' => $year,
                'summary' => [
                    'total_net_income' => $totalNetIncome,
                    'total_pending_income' => $totalPendingIncome,
                    'total_withdrawn_amount' => $totalWithdrawnAmount,
                    'total_orders' => $totalOrders,
                    'average_per_order' => $averagePerOrder,
                ],
                'months' => array_values($months),
            ],
        ]);
    }
}
