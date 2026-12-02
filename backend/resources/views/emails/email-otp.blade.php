<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Kode Verifikasi KantinGO</title>
</head>
<body style="margin:0;padding:24px;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:12px;border:1px solid #e2e8f0;padding:32px;">
        <div style="font-size:20px;font-weight:700;color:#ea580c;margin-bottom:16px;">KantinGO</div>
        <p style="margin:0 0 12px;font-size:15px;line-height:1.5;">Halo {{ $recipientName }},</p>
        <p style="margin:0 0 20px;font-size:15px;line-height:1.5;">Gunakan kode verifikasi berikut untuk mengaktifkan akun KantinGO Anda:</p>
        <div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:18px;text-align:center;margin:0 0 20px;">
            <span style="font-size:32px;font-weight:700;letter-spacing:8px;color:#c2410c;">{{ $code }}</span>
        </div>
        <p style="margin:0 0 8px;font-size:14px;color:#475569;">Kode ini berlaku selama <strong>{{ $expiresMinutes }} menit</strong> dan hanya dapat digunakan satu kali.</p>
        <p style="margin:0;font-size:13px;color:#64748b;">Jika Anda tidak merasa mendaftar di KantinGO, abaikan email ini.</p>
    </div>
</body>
</html>
