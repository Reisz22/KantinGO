<!DOCTYPE html>
<html lang="id" xmlns="http://www.w3.org/1999/xhtml">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="color-scheme" content="light only">
    <meta name="supported-color-schemes" content="light only">
    <title>Kode verifikasi KantinGO: {{ $code }}</title>
    <style>
        :root {
            color-scheme: light only;
            supported-color-schemes: light only;
        }
        body {
            margin: 0;
            padding: 0;
            background-color: #EEF1FF;
            color: #14163A;
            font-family: Arial, Helvetica, sans-serif;
        }
    </style>
</head>
<body bgcolor="#EEF1FF" style="margin:0;padding:0;background-color:#EEF1FF;color:#14163A;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;font-size:1px;line-height:1px;">
        Kode verifikasi KantinGO Anda: {{ $code }} (berlaku {{ $expiresMinutes }} menit).
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#EEF1FF" style="width:100%;background-color:#EEF1FF;margin:0;padding:0;border-collapse:collapse;">
        <tr>
            <td align="center" bgcolor="#EEF1FF" style="background-color:#EEF1FF;padding:24px 12px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="max-width:480px;width:100%;margin:0 auto;background-color:#FFFFFF;border:1px solid #D5DCF8;border-radius:12px;border-collapse:separate;overflow:hidden;">
                    <tr>
                        <td bgcolor="#F4FF72" align="left" style="background-color:#F4FF72;padding:18px 20px;border-bottom:3px solid #1329C0;">
                            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                                <tr>
                                    <td valign="middle" style="padding-right:10px;">
                                        <img src="https://kantingo-letsgo.vercel.app/logo-kantingo.png" alt="KantinGO" width="36" height="36" style="display:block;border:0;outline:none;text-decoration:none;width:36px;height:36px;font-family:Arial,Helvetica,sans-serif;font-size:8px;line-height:10px;font-weight:bold;color:#1329C0;">
                                    </td>
                                    <td valign="middle" style="font-family:Arial,Helvetica,sans-serif;font-size:22px;line-height:26px;color:#1329C0;font-weight:400;letter-spacing:-0.3px;">
                                        Kantin<strong style="font-weight:700;color:#1329C0;">GO</strong>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    <tr>
                        <td bgcolor="#FFFFFF" align="left" style="background-color:#FFFFFF;padding:24px 20px;font-family:Arial,Helvetica,sans-serif;color:#14163A;">
                            <p style="margin:0 0 12px 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:22px;color:#14163A;font-weight:700;">
                                Halo {{ $recipientName }},
                            </p>
                            <p style="margin:0 0 20px 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:22px;color:#14163A;">
                                Gunakan kode verifikasi berikut untuk mengaktifkan akun KantinGO Anda:
                            </p>
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 20px 0;border-collapse:collapse;">
                                <tr>
                                    <td align="center" bgcolor="#1329C0" style="background-color:#1329C0;border-radius:10px;padding:18px 12px;text-align:center;">
                                        <span style="display:inline-block;font-family:'Courier New',Courier,monospace;font-size:28px;line-height:34px;font-weight:700;letter-spacing:6px;color:#F4FF72;white-space:nowrap;">{{ $code }}</span>
                                    </td>
                                </tr>
                            </table>
                            <p style="margin:0 0 14px 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:21px;color:#14163A;">
                                Kode ini berlaku selama <strong style="color:#1329C0;">{{ $expiresMinutes }} menit</strong> dan hanya dapat digunakan satu kali.
                            </p>
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 14px 0;border-collapse:collapse;">
                                <tr>
                                    <td bgcolor="#EEF1FF" style="background-color:#EEF1FF;border-left:4px solid #1329C0;padding:10px 12px;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:19px;color:#14163A;">
                                        <strong style="color:#1329C0;">Penting:</strong> Jangan bagikan kode ini kepada siapa pun, termasuk pihak yang mengaku dari KantinGO.
                                    </td>
                                </tr>
                            </table>
                            <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:19px;color:#475569;">
                                Jika bukan Anda yang meminta kode ini, abaikan email ini.
                            </p>
                        </td>
                    </tr>
                    <tr>
                        <td bgcolor="#EEF1FF" align="center" style="background-color:#EEF1FF;padding:14px 20px;border-top:1px solid #D5DCF8;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#475569;text-align:center;">
                            Email otomatis, jangan dibalas.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
