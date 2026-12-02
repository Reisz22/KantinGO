import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Info,
  Loader2,
  MailCheck,
  RefreshCw,
} from "lucide-react";
import { ApiError, getDefaultHomeForUser, triggerSplash } from "../lib/auth";
import { authApi } from "../lib/api";
import { useUser } from "../lib/user";
import logoUrl from "../../logo_KantinGO.png";

interface VerifyEmailLocationState {
  email?: string;
  maskedEmail?: string;
  otpSent?: boolean;
  fromUnverifiedLogin?: boolean;
  fromRegister?: boolean;
}

function maskEmailAddress(email: string): string {
  const parts = email.split("@");
  if (parts.length !== 2) return "***";
  const [local, domain] = parts;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export default function VerifyEmail() {
  const navigate = useNavigate();
  const location = useLocation();
  const { refreshUser } = useUser();

  const state = (location.state as VerifyEmailLocationState | null) ?? {};
  const initialEmail = state.email?.trim() ?? "";
  const initialOtpSent = state.otpSent !== false;

  const [emailInput, setEmailInput] = useState(initialEmail);
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [countdown, setCountdown] = useState<number>(initialOtpSent ? 60 : 0);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<string>(() => {
    if (state.fromUnverifiedLogin) {
      return "Email Anda belum diverifikasi. Masukkan kode OTP Anda atau klik kirim ulang untuk mendapatkan kode baru.";
    }
    if (state.otpSent === false) {
      return "Kode OTP belum dapat dikirim otomatis. Silakan klik Kirim Ulang Kode OTP di bawah ini.";
    }
    if (state.fromRegister) {
      return "Pendaftaran berhasil. Tidak menemukan kode? Cek folder Spam atau Promosi, lalu tandai 'Bukan spam'. Email dikirim dari kantingoletsgo@gmail.com.";
    }
    return "";
  });

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const lastSubmittedCodeRef = useRef<string>("");

  const activeEmail = initialEmail || emailInput.trim();
  const displayMaskedEmail = useMemo(() => {
    if (state.maskedEmail) return state.maskedEmail;
    if (activeEmail) return maskEmailAddress(activeEmail);
    return "";
  }, [state.maskedEmail, activeEmail]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const submitCode = useCallback(
    async (code: string) => {
      if (loading || code.length !== 6 || !/^\d{6}$/.test(code)) return;
      if (!activeEmail) {
        setError("Masukkan alamat email Anda terlebih dahulu.");
        return;
      }

      lastSubmittedCodeRef.current = code;
      setError("");
      setLoading(true);
      try {
        const res = await authApi.verifyEmail(activeEmail, code);
        await refreshUser();
        triggerSplash();
        navigate(getDefaultHomeForUser(res.user), { replace: true });
      } catch (err: unknown) {
        if (err instanceof ApiError) {
          if (err.status === 429) {
            setError("Terlalu banyak percobaan, coba lagi nanti");
          } else if (err.status === 422 && err.errors) {
            const first = Object.values(err.errors).flat()[0];
            setError(
              first ||
                err.message ||
                "Kode OTP tidak valid atau sudah kedaluwarsa.",
            );
          } else {
            setError(
              err.message || "Kode OTP tidak valid atau sudah kedaluwarsa.",
            );
          }
        } else {
          setError("Terjadi kesalahan jaringan. Silakan coba lagi.");
        }
      } finally {
        setLoading(false);
      }
    },
    [activeEmail, loading, navigate, refreshUser],
  );

  const joinedCode = digits.join("");

  useEffect(() => {
    if (
      joinedCode.length === 6 &&
      /^\d{6}$/.test(joinedCode) &&
      joinedCode !== lastSubmittedCodeRef.current &&
      !loading
    ) {
      void submitCode(joinedCode);
    }
  }, [joinedCode, loading, submitCode]);

  const handleDigitChange = (index: number, rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, "");
    lastSubmittedCodeRef.current = "";
    setError("");

    if (!cleaned) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split("");
      setDigits((prev) => {
        const next = [...prev];
        for (let i = 0; i < 6; i++) {
          if (i >= index && chars[i - index] !== undefined) {
            next[i] = chars[i - index];
          }
        }
        return next;
      });
      const focusIdx = Math.min(index + chars.length, 5);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });

    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace") {
      if (digits[index]) {
        lastSubmittedCodeRef.current = "";
        setDigits((prev) => {
          const next = [...prev];
          next[index] = "";
          return next;
        });
      } else if (index > 0) {
        inputRefs.current[index - 1]?.focus();
        setDigits((prev) => {
          const next = [...prev];
          next[index - 1] = "";
          return next;
        });
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!pasted) return;
    lastSubmittedCodeRef.current = "";
    setError("");
    const next = ["", "", "", "", "", ""];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setDigits(next);
    const focusIdx = Math.min(pasted.length, 5);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleResend = async () => {
    if (countdown > 0 || resending) return;
    if (!activeEmail) {
      setError("Masukkan alamat email Anda terlebih dahulu.");
      return;
    }

    setError("");
    setNotice("");
    setResending(true);
    try {
      const res = await authApi.resendOtp(activeEmail);
      setNotice(res.message || "Kode OTP baru telah dikirim ke email Anda.");
      setCountdown(60);
      lastSubmittedCodeRef.current = "";
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.status === 429) {
          setError("Terlalu banyak percobaan, coba lagi nanti");
        } else {
          setError(err.message || "Gagal mengirim ulang kode OTP.");
        }
      } else {
        setError("Terjadi kesalahan jaringan. Silakan coba lagi.");
      }
    } finally {
      setResending(false);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinedCode.length !== 6) {
      setError("Masukkan 6 digit kode OTP.");
      return;
    }
    void submitCode(joinedCode);
  };

  return (
    <div className="min-h-dvh bg-surface flex items-center justify-center p-4 md:p-8">
      <div className="bg-white rounded-3xl shadow-card p-6 md:p-10 max-w-md w-full">
        <div className="text-center">
          <img
            src={logoUrl}
            alt="KantinGO"
            className="w-14 h-14 mx-auto mb-3"
          />
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-primary flex items-center justify-center mx-auto mb-3">
            <MailCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-navy mb-1">
            Verifikasi Email
          </h1>
          <p className="text-navy/60 text-xs mb-5 leading-relaxed">
            {displayMaskedEmail ? (
              <>
                Masukkan 6 digit kode OTP yang dikirim ke{" "}
                <span className="font-semibold text-navy">
                  {displayMaskedEmail}
                </span>
                .
              </>
            ) : (
              "Masukkan email dan 6 digit kode OTP Anda."
            )}
          </p>
        </div>

        {notice && (
          <div className="mb-4 p-3 rounded-xl bg-blue-50 border border-blue-200 text-primary text-xs font-medium flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleManualSubmit} className="space-y-5" noValidate>
          {!initialEmail && (
            <div>
              <label
                htmlFor="verify-email"
                className="block text-xs font-semibold text-navy mb-1"
              >
                Email
              </label>
              <input
                id="verify-email"
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="anda@gmail.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-navy mb-2 text-center">
              Kode OTP (6 Digit)
            </label>
            <div className="grid grid-cols-6 gap-2">
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={6}
                  value={digit}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  disabled={loading}
                  aria-label={`Digit OTP ke-${index + 1}`}
                  className={`h-12 w-full text-center text-lg font-bold rounded-xl border transition-all focus:outline-none ${
                    error
                      ? "border-rose-400 focus:border-rose-500 bg-rose-50/30"
                      : "border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/15"
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || joinedCode.length !== 6}
            className="w-full flex items-center justify-center gap-2 px-4 py-3.5 text-sm font-semibold text-white bg-primary hover:bg-primary-dark disabled:bg-slate-300 rounded-xl shadow-md transition-all active:scale-[0.98] cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Memverifikasi...</span>
              </>
            ) : (
              <span>Verifikasi Email</span>
            )}
          </button>
        </form>

        <div className="mt-4 p-3 rounded-xl bg-blue-50 border border-blue-200 text-primary text-xs font-medium flex items-start gap-2">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Tidak menemukan kode? Cek folder Spam atau Promosi, lalu tandai
            &apos;Bukan spam&apos;. Email dikirim dari{" "}
            <span className="font-semibold">kantingoletsgo@gmail.com</span>.
          </span>
        </div>

        <div className="mt-5 text-center space-y-3">
          <button
            type="button"
            onClick={handleResend}
            disabled={countdown > 0 || resending}
            className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-primary hover:underline disabled:text-navy/40 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`}
            />
            {countdown > 0 ? (
              <span>Kirim ulang dalam {countdown} detik</span>
            ) : resending ? (
              <span>Mengirim ulang...</span>
            ) : (
              <span>Kirim Ulang Kode OTP</span>
            )}
          </button>

          <div>
            <Link
              to="/login"
              className="inline-flex items-center gap-1 text-xs text-navy/60 hover:text-navy"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke halaman masuk</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
