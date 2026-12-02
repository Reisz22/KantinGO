<?php

namespace Tests\Feature;

use App\Mail\EmailOtpMail;
use App\Models\Canteen;
use App\Models\EmailOtp;
use App\Models\User;
use App\Models\Warung;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class EmailOtpTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_sends_otp_and_valid_otp_verifies_and_issues_token(): void
    {
        Mail::fake();

        $this->postJson('/api/v1/auth/register', [
            'name' => 'Rina Putri',
            'email' => 'rina@example.com',
            'phone' => '081234567899',
            'password' => 'KantinGO2026!',
            'password_confirmation' => 'KantinGO2026!',
            'role' => 'customer',
        ])->assertStatus(201);

        $sentCode = null;
        Mail::assertSent(EmailOtpMail::class, function (EmailOtpMail $mail) use (&$sentCode) {
            $sentCode = $mail->code;

            return $mail->hasTo('rina@example.com') && strlen($mail->code) === 6;
        });
        $this->assertNotNull($sentCode);

        $this->postJson('/api/v1/auth/verify-email', [
            'email' => 'rina@example.com',
            'code' => $sentCode,
        ])
            ->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.role', 'customer')
            ->assertJsonStructure(['data' => ['user', 'token', 'expires_at']]);

        $user = User::where('email', 'rina@example.com')->firstOrFail();
        $this->assertNotNull($user->email_verified_at);

        // Single-use: reusing the same OTP fails
        $this->postJson('/api/v1/auth/verify-email', [
            'email' => 'rina@example.com',
            'code' => $sentCode,
        ])->assertStatus(422);
    }

    public function test_login_is_rejected_for_unverified_user_with_403_email_unverified(): void
    {
        $user = User::factory()->unverified()->create([
            'email' => 'unverified@example.com',
            'password' => Hash::make('KantinGO2026!'),
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'KantinGO2026!',
        ])
            ->assertStatus(403)
            ->assertJsonPath('success', false)
            ->assertJsonPath('code', 'email_unverified');
    }

    public function test_wrong_otp_and_max_attempts_invalidate_code(): void
    {
        Mail::fake();

        $this->postJson('/api/v1/auth/register', [
            'name' => 'Dodi',
            'email' => 'dodi@example.com',
            'password' => 'KantinGO2026!',
            'password_confirmation' => 'KantinGO2026!',
            'role' => 'customer',
        ])->assertStatus(201);

        $sentCode = null;
        Mail::assertSent(EmailOtpMail::class, function (EmailOtpMail $mail) use (&$sentCode) {
            $sentCode = $mail->code;

            return true;
        });

        $wrongCode = $sentCode === '000000' ? '111111' : '000000';

        for ($i = 0; $i < 5; $i++) {
            $this->withServerVariables(['REMOTE_ADDR' => '10.0.1.'.($i + 1)])
                ->postJson('/api/v1/auth/verify-email', [
                    'email' => 'dodi@example.com',
                    'code' => $wrongCode,
                ])->assertStatus(422);
        }

        // After 5 wrong attempts, even the real code is rejected (use a fresh IP to bypass route throttle)
        $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.2'])
            ->postJson('/api/v1/auth/verify-email', [
                'email' => 'dodi@example.com',
                'code' => $sentCode,
            ])->assertStatus(422);
    }

    public function test_expired_otp_is_rejected(): void
    {
        Mail::fake();

        $this->postJson('/api/v1/auth/register', [
            'name' => 'Eka',
            'email' => 'eka@example.com',
            'password' => 'KantinGO2026!',
            'password_confirmation' => 'KantinGO2026!',
            'role' => 'customer',
        ])->assertStatus(201);

        $sentCode = null;
        Mail::assertSent(EmailOtpMail::class, function (EmailOtpMail $mail) use (&$sentCode) {
            $sentCode = $mail->code;

            return true;
        });

        $user = User::where('email', 'eka@example.com')->firstOrFail();
        EmailOtp::where('user_id', $user->id)->update(['expires_at' => now()->subMinute()]);

        $this->postJson('/api/v1/auth/verify-email', [
            'email' => 'eka@example.com',
            'code' => $sentCode,
        ])->assertStatus(422);
    }

    public function test_resend_otp_respects_60s_cooldown_and_returns_generic_response(): void
    {
        Mail::fake();

        $user = User::factory()->unverified()->create([
            'email' => 'fajar@example.com',
        ]);
        EmailOtp::create([
            'user_id' => $user->id,
            'code_hash' => hash_hmac('sha256', '123456', (string) config('app.key')),
            'expires_at' => now()->addMinutes(10),
            'attempts' => 0,
            'last_sent_at' => now(),
        ]);

        // Immediately resending within 60s should return generic 200 without sending an email
        $this->postJson('/api/v1/auth/resend-otp', [
            'email' => 'fajar@example.com',
        ])->assertStatus(200)
            ->assertJsonPath('success', true);

        Mail::assertNothingSent();

        // Unknown email also returns generic 200
        $this->postJson('/api/v1/auth/resend-otp', [
            'email' => 'unknown-user@example.com',
        ])->assertStatus(200)
            ->assertJsonPath('success', true);

        Mail::assertNothingSent();

        // After 61 seconds, resend sends a new OTP
        EmailOtp::where('user_id', $user->id)->update(['last_sent_at' => now()->subSeconds(61)]);

        $this->postJson('/api/v1/auth/resend-otp', [
            'email' => 'fajar@example.com',
        ])->assertStatus(200);

        $this->assertEquals(2, EmailOtp::where('user_id', $user->id)->count());
        Mail::assertSent(EmailOtpMail::class, 1);
    }

    public function test_resend_otp_respects_hourly_limit_of_five(): void
    {
        Mail::fake();

        $user = User::factory()->unverified()->create([
            'email' => 'limit@example.com',
        ]);

        for ($i = 0; $i < 5; $i++) {
            EmailOtp::create([
                'user_id' => $user->id,
                'code_hash' => hash_hmac('sha256', '12345'.$i, (string) config('app.key')),
                'expires_at' => now()->addMinutes(10),
                'attempts' => 0,
                'last_sent_at' => now()->subMinutes(10 - $i),
                'created_at' => now()->subMinutes(10 - $i),
            ]);
        }

        $this->postJson('/api/v1/auth/resend-otp', [
            'email' => 'limit@example.com',
        ])->assertStatus(200)
            ->assertJsonPath('success', true);

        Mail::assertNothingSent();
        $this->assertEquals(5, EmailOtp::where('user_id', $user->id)->count());
    }

    public function test_partner_remains_pending_after_email_verification(): void
    {
        Mail::fake();
        $canteen = Canteen::factory()->create();

        $this->postJson('/api/v1/auth/register', [
            'name' => 'Mitra Baru',
            'email' => 'mitra.baru@example.com',
            'phone' => '081299998888',
            'password' => 'KantinGO2026!',
            'password_confirmation' => 'KantinGO2026!',
            'role' => 'partner',
            'warung_name' => 'Warung Baru',
            'canteen_id' => $canteen->id,
        ])->assertStatus(201);

        $sentCode = null;
        Mail::assertSent(EmailOtpMail::class, function (EmailOtpMail $mail) use (&$sentCode) {
            $sentCode = $mail->code;

            return true;
        });

        $this->postJson('/api/v1/auth/verify-email', [
            'email' => 'mitra.baru@example.com',
            'code' => $sentCode,
        ])
            ->assertStatus(200)
            ->assertJsonPath('data.user.role', 'warung_owner')
            ->assertJsonPath('data.user.warung.status', 'pending');

        $this->assertDatabaseHas(Warung::class, [
            'name' => 'Warung Baru',
            'status' => 'pending',
        ]);
    }

    public function test_seeded_verified_accounts_can_still_login(): void
    {
        $seedPassword = 'SeedPassword123!';
        $admin = User::factory()->admin()->create([
            'email' => 'seed.admin@kantingo.id',
            'password' => Hash::make($seedPassword),
            'email_verified_at' => now(),
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => $admin->email,
            'password' => $seedPassword,
        ])
            ->assertStatus(200)
            ->assertJsonPath('data.user.role', 'admin');
    }

    public function test_cron_cleanup_requires_secret_and_deletes_expired_otps_and_stale_unverified_users(): void
    {
        config(['services.cron.secret' => 'test-cron-secret']);

        $staleUser = User::factory()->unverified()->create([
            'email' => 'stale@example.com',
            'created_at' => now()->subHours(25),
        ]);
        $freshUser = User::factory()->unverified()->create([
            'email' => 'fresh@example.com',
            'created_at' => now()->subHours(2),
        ]);

        EmailOtp::create([
            'user_id' => $freshUser->id,
            'code_hash' => hash_hmac('sha256', '123456', (string) config('app.key')),
            'expires_at' => now()->subMinute(),
            'attempts' => 0,
            'last_sent_at' => now()->subMinutes(15),
        ]);

        $this->getJson('/api/v1/cron/cleanup-unverified')->assertStatus(401);

        $this->withToken('test-cron-secret')
            ->getJson('/api/v1/cron/cleanup-unverified')
            ->assertStatus(200)
            ->assertJsonPath('data.deleted_otps', 1)
            ->assertJsonPath('data.deleted_unverified_users', 1);

        $this->assertDatabaseMissing('users', ['id' => $staleUser->id]);
        $this->assertDatabaseHas('users', ['id' => $freshUser->id]);
    }

    public function test_email_otp_mailable_has_expected_subject_headers_and_multipart_content(): void
    {
        $mailable = new EmailOtpMail(
            recipientName: 'Siti Aminah',
            code: '482910',
            expiresMinutes: 10,
        );

        $mailable->assertHasSubject('Kode verifikasi KantinGO: 482910');
        $this->assertSame([
            'Auto-Submitted' => 'auto-generated',
            'X-Auto-Response-Suppress' => 'All',
        ], $mailable->headers()->text);

        $mailable->assertSeeInHtml('Halo Siti Aminah,');
        $mailable->assertSeeInHtml('482910');
        $mailable->assertSeeInHtml('white-space:nowrap;', false);
        $mailable->assertSeeInHtml('<meta name="color-scheme" content="light only">', false);
        $mailable->assertSeeInHtml('10 menit');
        $mailable->assertSeeInHtml('Jangan bagikan kode ini');
        $mailable->assertSeeInHtml('abaikan email ini');
        $mailable->assertSeeInHtml('Email otomatis, jangan dibalas.');

        $mailable->assertSeeInText('Halo Siti Aminah,');
        $mailable->assertSeeInText('482910');
        $mailable->assertSeeInText('10 menit');
        $mailable->assertSeeInText('Jangan bagikan kode ini');
        $mailable->assertSeeInText('abaikan email ini');
        $mailable->assertSeeInText('Email otomatis, jangan dibalas.');
    }
}
