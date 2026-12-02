import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDownCircle,
  Banknote,
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Receipt,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  partnerApi,
  type PaginationMeta,
  type PartnerMonthlyRecapData,
  type PartnerMonthlyRecapMonth,
} from "../../lib/api";
import { ApiError } from "../../lib/auth";
import { formatRupiah } from "../../lib/format";
import {
  AUTO_REFRESH_BACKGROUND_MS,
  useAutoRefresh,
} from "../../lib/useAutoRefresh";

const PAYOUT_MIN_AMOUNT = 10000;

function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `wd-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function PartnerWallet() {
  const [pendingBalance, setPendingBalance] = useState(0);
  const [availableBalance, setAvailableBalance] = useState(0);
  const [bankAccount, setBankAccount] = useState<{
    bank_name: string;
    account_holder: string;
    account_number_masked: string;
  } | null>(null);

  // Form rekening
  const [bankName, setBankName] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [savingBank, setSavingBank] = useState(false);
  const [bankFieldErrors, setBankFieldErrors] = useState<Record<string, string>>({});

  // Form tarik saldo
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawFieldErrors, setWithdrawFieldErrors] = useState<Record<string, string>>({});
  const withdrawLockRef = useRef(false);
  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey());

  // Riwayat transaksi & pencairan
  const [historyTab, setHistoryTab] = useState<"transactions" | "withdrawals">("transactions");
  const [transactions, setTransactions] = useState<any[]>([]);
  const [txMeta, setTxMeta] = useState<PaginationMeta | null>(null);
  const [txPage, setTxPage] = useState(1);

  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [wdMeta, setWdMeta] = useState<PaginationMeta | null>(null);
  const [wdPage, setWdPage] = useState(1);

  // Rekap keuangan bulanan
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - i);
  const [recapYear, setRecapYear] = useState<number>(currentYear);
  const [recap, setRecap] = useState<PartnerMonthlyRecapData | null>(null);
  const [loadingRecap, setLoadingRecap] = useState<boolean>(true);
  const [activeMonth, setActiveMonth] = useState<PartnerMonthlyRecapMonth | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const loadWallet = useCallback(async (page = 1, silent = false) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const data = await partnerApi.getWallet(page);
      setPendingBalance(data.pending_balance ?? 0);
      setAvailableBalance(data.available_balance ?? 0);
      setBankAccount(data.bank_account ?? null);
      if (data.bank_account) {
        setBankName((prev) => prev || data.bank_account!.bank_name);
        setAccountHolder((prev) => prev || data.bank_account!.account_holder);
      }
      setTransactions(data.transactions || []);
      setTxMeta(data.meta || null);
    } catch (err: any) {
      setError(err?.message || "Gagal memuat data dompet.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadWithdrawals = useCallback(async (page = 1) => {
    try {
      const res = await partnerApi.getWithdrawals(page);
      setWithdrawals(res.items || []);
      setWdMeta(res.meta || null);
    } catch (err: any) {
      setError(err?.message || "Gagal memuat riwayat pencairan.");
    }
  }, []);

  useEffect(() => {
    loadWallet(txPage, false);
  }, [loadWallet, txPage]);

  useAutoRefresh(() => loadWallet(txPage, true), {
    intervalMs: AUTO_REFRESH_BACKGROUND_MS,
    runOnMount: false,
  });

  useEffect(() => {
    loadWithdrawals(wdPage);
  }, [loadWithdrawals, wdPage]);

  const loadMonthlyRecap = useCallback(async (year: number) => {
    setLoadingRecap(true);
    try {
      const data = await partnerApi.getMonthlyRecap(year);
      setRecap(data);
      setActiveMonth(null);
    } catch {
      // Biarkan ringkasan kosong bila gagal sementara
    } finally {
      setLoadingRecap(false);
    }
  }, []);

  useEffect(() => {
    loadMonthlyRecap(recapYear);
  }, [loadMonthlyRecap, recapYear]);

  const handleSaveBank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingBank) return;
    setError("");
    setBankFieldErrors({});
    setSuccessMsg("");
    if (!bankName.trim() || !accountHolder.trim() || !accountNumber.trim()) {
      setError("Nama bank, nama pemilik, dan nomor rekening wajib diisi.");
      return;
    }

    setSavingBank(true);
    try {
      const saved = await partnerApi.updateBankAccount({
        bank_name: bankName.trim(),
        account_holder: accountHolder.trim(),
        account_number: accountNumber.trim(),
      });
      setBankAccount(saved);
      setAccountNumber("");
      setSuccessMsg("Rekening bank berhasil disimpan.");
    } catch (err: any) {
      if (err instanceof ApiError && err.status === 422 && err.errors) {
        const mapped: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors)) {
          if (Array.isArray(msgs) && msgs.length > 0) mapped[k] = msgs[0];
        }
        setBankFieldErrors(mapped);
      }
      setError(err?.message || "Gagal menyimpan rekening bank.");
    } finally {
      setSavingBank(false);
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (withdrawLockRef.current || withdrawing) return;

    setError("");
    setWithdrawFieldErrors({});
    setSuccessMsg("");

    if (!bankAccount) {
      setError("Simpan rekening bank terlebih dahulu sebelum menarik saldo.");
      return;
    }

    const amount = Number(withdrawAmount);
    if (!Number.isInteger(amount) || amount < PAYOUT_MIN_AMOUNT) {
      setError(`Minimal penarikan saldo adalah ${formatRupiah(PAYOUT_MIN_AMOUNT)}.`);
      return;
    }
    if (amount > availableBalance) {
      setError("Nominal penarikan tidak boleh melebihi saldo tersedia.");
      return;
    }

    withdrawLockRef.current = true;
    setWithdrawing(true);
    try {
      await partnerApi.withdraw(amount, idempotencyKeyRef.current);
      idempotencyKeyRef.current = generateIdempotencyKey();
      setWithdrawAmount("");
      setSuccessMsg("Permintaan tarik saldo berhasil diproses.");
      await Promise.all([loadWallet(1), loadWithdrawals(1), loadMonthlyRecap(recapYear)]);
      setTxPage(1);
      setWdPage(1);
    } catch (err: any) {
      if (err instanceof ApiError && err.status === 422 && err.errors) {
        const mapped: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors)) {
          if (Array.isArray(msgs) && msgs.length > 0) mapped[k] = msgs[0];
        }
        setWithdrawFieldErrors(mapped);
      }
      setError(err?.message || "Gagal memproses penarikan saldo.");
    } finally {
      withdrawLockRef.current = false;
      setWithdrawing(false);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-5 md:py-8 space-y-5">
      <div>
        <h1 className="text-xl md:text-2xl font-black text-navy tracking-tight">
          Dompet & Pencairan
        </h1>
        <p className="text-xs text-navy/60">
          Pantau saldo masuk, atur rekening tujuan, dan tarik saldo warung.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Kartu Saldo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-navy/60 font-medium">Saldo Tertahan</p>
            <p className="text-2xl font-black text-amber-600 mt-0.5">
              {formatRupiah(pendingBalance)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-navy/60 font-medium">Saldo Tersedia</p>
            <p className="text-2xl font-black text-emerald-600 mt-0.5">
              {formatRupiah(availableBalance)}
            </p>
          </div>
        </div>
      </div>

      {/* Rekap Keuangan Bulanan */}
      <section className="bg-white rounded-3xl p-5 shadow-xs border border-slate-100 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            <div>
              <h2 className="text-base font-bold text-navy">Rekap Keuangan Bulanan</h2>
              <p className="text-[11px] text-navy/60">
                Ringkasan pendapatan bersih, pesanan selesai, dan pencairan per bulan.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="recap-year-select" className="text-xs font-semibold text-navy/70">
              Tahun:
            </label>
            <select
              id="recap-year-select"
              value={recapYear}
              onChange={(e) => setRecapYear(Number(e.target.value))}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-navy focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 4 Kartu Ringkasan */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-navy/60">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
              <span>Pendapatan Bersih</span>
            </div>
            <p className="text-base md:text-lg font-black text-emerald-600 mt-1">
              {formatRupiah(recap?.summary.total_net_income ?? 0)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-navy/60">
              <Receipt className="w-3.5 h-3.5 text-primary" />
              <span>Pesanan Selesai</span>
            </div>
            <p className="text-base md:text-lg font-black text-navy mt-1">
              {recap?.summary.total_orders ?? 0} order
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-navy/60">
              <Banknote className="w-3.5 h-3.5 text-amber-600" />
              <span>Rata-rata/Order</span>
            </div>
            <p className="text-base md:text-lg font-black text-navy mt-1">
              {formatRupiah(recap?.summary.average_per_order ?? 0)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-navy/60">
              <ArrowDownCircle className="w-3.5 h-3.5 text-sky-600" />
              <span>Total Dicairkan</span>
            </div>
            <p className="text-base md:text-lg font-black text-sky-700 mt-1">
              {formatRupiah(recap?.summary.total_withdrawn_amount ?? 0)}
            </p>
          </div>
        </div>

        {/* Grafik Batang SVG Responsif */}
        {loadingRecap ? (
          <div className="py-12 flex items-center justify-center text-navy/60 text-xs">
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
            Memuat grafik rekap bulanan...
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-semibold text-navy/75">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" />
                  Pendapatan Bersih
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-navy/75">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-400 inline-block" />
                  Tertahan
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-navy/75">
                  <span className="w-2.5 h-2.5 rounded-xs bg-sky-500 inline-block" />
                  Dicairkan
                </span>
              </div>
              <span className="text-navy/50">Arahkan kursor atau klik batang bulan untuk detail</span>
            </div>

            {(() => {
              const months = recap?.months ?? [];
              const maxVal = Math.max(
                10000,
                ...months.map((m) =>
                  Math.max(m.net_income, m.pending_income, m.withdrawn_amount)
                )
              );
              const chartW = 720;
              const chartH = 230;
              const padL = 56;
              const padR = 16;
              const padT = 16;
              const padB = 34;
              const plotW = chartW - padL - padR;
              const plotH = chartH - padT - padB;
              const colW = months.length > 0 ? plotW / months.length : plotW / 12;
              const barW = Math.min(11, Math.max(6, colW * 0.22));
              const ticks = [0, 0.25, 0.5, 0.75, 1];

              return (
                <div className="relative w-full overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${chartW} ${chartH}`}
                    className="w-full min-w-[540px] h-auto select-none"
                    role="img"
                    aria-label={`Grafik rekap keuangan bulanan tahun ${recapYear}`}
                  >
                    {ticks.map((t) => {
                      const y = padT + plotH * (1 - t);
                      const val = Math.round(maxVal * t);
                      const shortVal =
                        val >= 1000000
                          ? `${(val / 1000000).toFixed(1)}jt`
                          : val >= 1000
                            ? `${Math.round(val / 1000)}rb`
                            : `${val}`;
                      return (
                        <g key={t}>
                          <line
                            x1={padL}
                            y1={y}
                            x2={chartW - padR}
                            y2={y}
                            stroke="#e2e8f0"
                            strokeDasharray={t === 0 ? undefined : "3 3"}
                            strokeWidth="1"
                          />
                          <text
                            x={padL - 8}
                            y={y + 3}
                            textAnchor="end"
                            className="fill-slate-400 text-[10px] font-medium"
                          >
                            {shortVal}
                          </text>
                        </g>
                      );
                    })}

                    {months.map((m, idx) => {
                      const centerX = padL + colW * idx + colW / 2;
                      const netH = (m.net_income / maxVal) * plotH;
                      const pendH = (m.pending_income / maxVal) * plotH;
                      const wdH = (m.withdrawn_amount / maxVal) * plotH;
                      const isSelected = activeMonth?.month === m.month;

                      return (
                        <g
                          key={m.month}
                          className="cursor-pointer"
                          onMouseEnter={() => setActiveMonth(m)}
                          onClick={() => setActiveMonth(m)}
                        >
                          <rect
                            x={padL + colW * idx + 2}
                            y={padT}
                            width={colW - 4}
                            height={plotH}
                            rx={6}
                            fill={isSelected ? "#f1f5f9" : "transparent"}
                          />
                          <rect
                            x={centerX - barW * 1.5 - 2}
                            y={padT + plotH - netH}
                            width={barW}
                            height={Math.max(netH, m.net_income > 0 ? 3 : 0)}
                            rx={3}
                            fill="#10b981"
                          />
                          <rect
                            x={centerX - barW * 0.5}
                            y={padT + plotH - pendH}
                            width={barW}
                            height={Math.max(pendH, m.pending_income > 0 ? 3 : 0)}
                            rx={3}
                            fill="#fbbf24"
                          />
                          <rect
                            x={centerX + barW * 0.5 + 2}
                            y={padT + plotH - wdH}
                            width={barW}
                            height={Math.max(wdH, m.withdrawn_amount > 0 ? 3 : 0)}
                            rx={3}
                            fill="#0ea5e9"
                          />
                          <text
                            x={centerX}
                            y={chartH - 12}
                            textAnchor="middle"
                            className={`text-[11px] font-bold ${
                              isSelected ? "fill-navy" : "fill-slate-500"
                            }`}
                          >
                            {m.label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              );
            })()}

            {activeMonth && (
              <div className="rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-black text-navy">
                    {activeMonth.label} {recapYear} ({activeMonth.month})
                  </p>
                  <p className="text-[11px] text-navy/60">
                    {activeMonth.total_orders} pesanan selesai
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <div>
                    <span className="text-[10px] text-navy/55 block">Pendapatan Bersih</span>
                    <span className="font-bold text-emerald-600">
                      {formatRupiah(activeMonth.net_income)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-navy/55 block">Tertahan</span>
                    <span className="font-bold text-amber-600">
                      {formatRupiah(activeMonth.pending_income)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-navy/55 block">Dicairkan</span>
                    <span className="font-bold text-sky-700">
                      {formatRupiah(activeMonth.withdrawn_amount)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Rekening & Tarik Saldo */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Form Rekening Bank */}
        <form
          onSubmit={handleSaveBank}
          className="bg-white rounded-3xl p-5 shadow-xs border border-slate-100 space-y-3.5"
        >
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold text-navy">Rekening Pencairan</h2>
          </div>

          {bankAccount && (
            <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-xs space-y-0.5">
              <p className="font-bold text-navy">
                {bankAccount.bank_name} • {bankAccount.account_number_masked}
              </p>
              <p className="text-navy/70">a.n. {bankAccount.account_holder}</p>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-navy mb-1">
              Nama Bank / E-Wallet
            </label>
            <input
              type="text"
              required
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="Contoh: BCA / BRI / Mandiri"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary"
            />
            {bankFieldErrors.bank_name && (
              <p className="text-[11px] text-rose-600 mt-1 font-medium">{bankFieldErrors.bank_name}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-navy mb-1">
              Nama Pemilik Rekening
            </label>
            <input
              type="text"
              required
              value={accountHolder}
              onChange={(e) => setAccountHolder(e.target.value)}
              placeholder="Sesuai buku tabungan"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary"
            />
            {bankFieldErrors.account_holder && (
              <p className="text-[11px] text-rose-600 mt-1 font-medium">{bankFieldErrors.account_holder}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-navy mb-1">
              Nomor Rekening Baru
            </label>
            <input
              type="text"
              required
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder={
                bankAccount
                  ? `Saat ini: ${bankAccount.account_number_masked}`
                  : "Masukkan nomor rekening"
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary"
            />
            {bankFieldErrors.account_number && (
              <p className="text-[11px] text-rose-600 mt-1 font-medium">{bankFieldErrors.account_number}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={savingBank}
            className="w-full py-3 rounded-xl border border-primary text-primary hover:bg-blue-50 disabled:opacity-50 text-xs font-bold cursor-pointer"
          >
            {savingBank ? "Menyimpan..." : "Simpan Rekening"}
          </button>
        </form>

        {/* Form Tarik Saldo */}
        <form
          onSubmit={handleWithdraw}
          className="bg-white rounded-3xl p-5 shadow-xs border border-slate-100 space-y-3.5 flex flex-col justify-between"
        >
          <div className="space-y-3.5">
            <div className="flex items-center gap-2">
              <Banknote className="w-5 h-5 text-emerald-600" />
              <h2 className="text-base font-bold text-navy">Tarik Saldo</h2>
            </div>

            <p className="text-xs text-navy/60">
              Minimal penarikan {formatRupiah(PAYOUT_MIN_AMOUNT)}. Maksimal{" "}
              {formatRupiah(availableBalance)}.
            </p>

            <div>
              <label className="block text-xs font-semibold text-navy mb-1">
                Nominal Penarikan (Rp)
              </label>
              <input
                type="number"
                min={PAYOUT_MIN_AMOUNT}
                max={availableBalance > 0 ? availableBalance : undefined}
                required
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                placeholder="10000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary"
              />
              {withdrawFieldErrors.amount && (
                <p className="text-[11px] text-rose-600 mt-1 font-medium">{withdrawFieldErrors.amount}</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={withdrawing || availableBalance < PAYOUT_MIN_AMOUNT}
            className="w-full py-3 rounded-xl bg-primary hover:bg-primary-dark disabled:bg-slate-300 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            {withdrawing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ArrowDownCircle className="w-4 h-4" />
            )}
            <span>{withdrawing ? "Memproses..." : "Tarik saldo"}</span>
          </button>
        </form>
      </div>

      {/* Riwayat Transaksi & Pencairan */}
      <section className="bg-white rounded-3xl p-5 shadow-xs border border-slate-100 space-y-4">
        <div className="grid grid-cols-2 gap-2 bg-surface p-1 rounded-xl max-w-sm">
          <button
            type="button"
            onClick={() => setHistoryTab("transactions")}
            className={`py-2 px-3 rounded-lg text-xs font-bold cursor-pointer ${
              historyTab === "transactions"
                ? "bg-white text-primary shadow-xs"
                : "text-navy/65"
            }`}
          >
            Riwayat Transaksi
          </button>
          <button
            type="button"
            onClick={() => setHistoryTab("withdrawals")}
            className={`py-2 px-3 rounded-lg text-xs font-bold cursor-pointer ${
              historyTab === "withdrawals"
                ? "bg-white text-primary shadow-xs"
                : "text-navy/65"
            }`}
          >
            Riwayat Pencairan
          </button>
        </div>

        {loading ? (
          <div className="py-10 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : historyTab === "transactions" ? (
          transactions.length === 0 ? (
            <p className="text-xs text-navy/60 py-6 text-center">
              Belum ada riwayat transaksi dompet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="border border-slate-100 rounded-xl p-3.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-navy">{tx.description || tx.type}</p>
                    <p className="text-[11px] text-navy/55">{tx.created_at}</p>
                  </div>
                  <span
                    className={`font-black ${
                      tx.direction === "credit" ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {tx.direction === "credit" ? "+" : "-"}
                    {formatRupiah(Math.abs(Number(tx.amount ?? 0)))}
                  </span>
                </div>
              ))}

              {txMeta && txMeta.last_page > 1 && (
                <div className="flex items-center justify-between pt-2 text-xs">
                  <button
                    type="button"
                    disabled={txPage <= 1}
                    onClick={() => setTxPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Sebelumnya
                  </button>
                  <span className="text-navy/65">
                    Halaman {txMeta.current_page} dari {txMeta.last_page}
                  </span>
                  <button
                    type="button"
                    disabled={txPage >= txMeta.last_page}
                    onClick={() => setTxPage((p) => p + 1)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    Berikutnya
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )
        ) : withdrawals.length === 0 ? (
          <p className="text-xs text-navy/60 py-6 text-center">
            Belum ada riwayat pencairan dana.
          </p>
        ) : (
          <div className="space-y-2.5">
            {withdrawals.map((wd) => (
              <div
                key={wd.id}
                className="border border-slate-100 rounded-xl p-3.5 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-bold text-navy">{wd.reference || `WD-${wd.id}`}</p>
                  <p className="text-[11px] text-navy/55">
                    Status: <span className="font-semibold">{wd.status}</span> •{" "}
                    {wd.created_at}
                  </p>
                </div>
                <span className="font-black text-navy">
                  {formatRupiah(wd.amount ?? 0)}
                </span>
              </div>
            ))}

            {wdMeta && wdMeta.last_page > 1 && (
              <div className="flex items-center justify-between pt-2 text-xs">
                <button
                  type="button"
                  disabled={wdPage <= 1}
                  onClick={() => setWdPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Sebelumnya
                </button>
                <span className="text-navy/65">
                  Halaman {wdMeta.current_page} dari {wdMeta.last_page}
                </span>
                <button
                  type="button"
                  disabled={wdPage >= wdMeta.last_page}
                  onClick={() => setWdPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                >
                  Berikutnya
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
