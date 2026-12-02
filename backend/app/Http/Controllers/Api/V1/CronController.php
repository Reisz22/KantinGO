<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\EmailOtp;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CronController extends Controller
{
    public function cleanupUnverified(Request $request): JsonResponse
    {
        $expected = (string) config('services.cron.secret', '');
        $provided = (string) ($request->bearerToken() ?: $request->header('X-Cron-Secret', ''));

        if ($expected === '' || $provided === '' || ! hash_equals($expected, $provided)) {
            return response()->json([
                'success' => false,
                'message' => 'Tidak diizinkan.',
            ], 401);
        }

        $deletedOtps = EmailOtp::where('expires_at', '<', now())
            ->orWhereNotNull('consumed_at')
            ->delete();

        $deletedUsers = User::withTrashed()
            ->whereNull('email_verified_at')
            ->where('created_at', '<', now()->subHours(24))
            ->forceDelete();

        return response()->json([
            'success' => true,
            'message' => 'Pembersihan selesai.',
            'data' => [
                'deleted_otps' => $deletedOtps,
                'deleted_unverified_users' => $deletedUsers,
            ],
        ]);
    }
}
