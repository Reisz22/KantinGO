<?php

namespace App\Services\Auth;

use App\Mail\EmailOtpMail;
use App\Models\EmailOtp;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class EmailOtpService
{
    public const OTP_TTL_MINUTES = 10;

    public const MAX_ATTEMPTS = 5;

    public const RESEND_COOLDOWN_SECONDS = 60;

    public const MAX_RESENDS_PER_HOUR = 5;

    public function generateAndSend(User $user): void
    {
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $now = now();

        DB::transaction(function () use ($user, $code, $now): void {
            EmailOtp::where('user_id', $user->id)
                ->whereNull('consumed_at')
                ->update(['consumed_at' => $now]);

            EmailOtp::create([
                'user_id' => $user->id,
                'code_hash' => $this->hashCode($code),
                'expires_at' => $now->copy()->addMinutes(self::OTP_TTL_MINUTES),
                'attempts' => 0,
                'last_sent_at' => $now,
            ]);
        });

        try {
            Mail::to($user->email)->send(new EmailOtpMail(
                recipientName: $user->name,
                code: $code,
                expiresMinutes: self::OTP_TTL_MINUTES,
            ));
        } catch (Throwable $e) {
            Log::error('Gagal mengirim email OTP.', [
                'user_id' => $user->id,
                'exception' => get_class($e),
                'message' => $e->getMessage(),
            ]);
        }
    }

    public function resendIfAllowed(User $user): bool
    {
        if ($user->email_verified_at !== null) {
            return false;
        }

        $now = now();

        $latest = EmailOtp::where('user_id', $user->id)
            ->latest('id')
            ->first();

        if ($latest && $latest->last_sent_at->gt($now->copy()->subSeconds(self::RESEND_COOLDOWN_SECONDS))) {
            return false;
        }

        $recentCount = EmailOtp::where('user_id', $user->id)
            ->where('created_at', '>=', $now->copy()->subHour())
            ->count();

        if ($recentCount >= self::MAX_RESENDS_PER_HOUR) {
            return false;
        }

        $this->generateAndSend($user);

        return true;
    }

    public function verify(User $user, string $code): bool
    {
        return DB::transaction(function () use ($user, $code): bool {
            $otp = EmailOtp::where('user_id', $user->id)
                ->whereNull('consumed_at')
                ->latest('id')
                ->lockForUpdate()
                ->first();

            if (! $otp || $otp->expires_at->isPast() || $otp->attempts >= self::MAX_ATTEMPTS) {
                return false;
            }

            $otp->attempts += 1;
            $isMatch = hash_equals($otp->code_hash, $this->hashCode($code));

            if ($isMatch) {
                $otp->consumed_at = now();
                $otp->save();

                return true;
            }

            if ($otp->attempts >= self::MAX_ATTEMPTS) {
                $otp->consumed_at = now();
            }

            $otp->save();

            return false;
        });
    }

    public function maskEmail(string $email): string
    {
        $parts = explode('@', $email, 2);
        if (count($parts) !== 2) {
            return '***';
        }

        [$local, $domain] = $parts;
        $visible = mb_substr($local, 0, min(2, mb_strlen($local)));

        return $visible.'***@'.$domain;
    }

    private function hashCode(string $code): string
    {
        return hash_hmac('sha256', $code, (string) config('app.key'));
    }
}
