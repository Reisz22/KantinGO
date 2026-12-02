import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Loader2, RefreshCw, Store, Wallet } from "lucide-react";
import { adminApi, type AdminWalletSummary } from "../../lib/api";
import { ApiError } from "../../lib/auth";
import { formatRupiah } from "../../lib/format";

export default function AdminSummary() {
  const [summary, setSummary] = useState<AdminWalletSummary | null>(null);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [walletData, pendingList, approvedList, rejectedList] = await Promise.all([
        adminApi.getWalletSummary(),
        adminApi.getPartnerApplications("pending"),
        adminApi.getPartnerApplications("approved"),
        adminApi.getPartnerApplications("rejected"),
      ]);
      setSummary(walletData);
      setCounts({
        pending: pendingList.length,
        approved: approvedList.length,
        rejected: rejectedList.length,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal memuat ringkasan admin.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 flex flex-col items-center justify-center text-slate-500 gap-2">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
        <span className="text-sm">Memuat ringkasan platform...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center space-y-3">
        <AlertCircle className="w-6 h-6 text-red-600 mx-auto" />
        <p className="text-sm font-medium text-red-700">{error}</p>
        <button
          type="button"
          onClick={loadSummary}
          className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl cursor-pointer"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  const platformBalance = Number(summary?.platform_balance ?? 0);
  const totalPayouts = Number(summary?.total_payouts ?? summary?.total_disbursed ?? 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900">Ringkasan Platform</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Saldo platform, total pencairan, dan statistik mitra.
          </p>
        </div>
        <button
          type="button"
          onClick={loadSummary}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Muat Ulang</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Wallet className="w-4 h-4 text-primary" />
            <span>Saldo Platform</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{formatRupiah(platformBalance)}</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Wallet className="w-4 h-4 text-emerald-600" />
            <span>Total Pencairan</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{formatRupiah(totalPayouts)}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Store className="w-4 h-4 text-primary" />
          <span>Jumlah Mitra per Status</span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-amber-50 border border-amber-100 p-3 text-center">
            <p className="text-xs font-medium text-amber-700">Pending</p>
            <p className="text-xl font-bold text-amber-900 mt-1">{counts.pending}</p>
          </div>
          <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-center">
            <p className="text-xs font-medium text-emerald-700">Approved</p>
            <p className="text-xl font-bold text-emerald-900 mt-1">{counts.approved}</p>
          </div>
          <div className="rounded-xl bg-red-50 border border-red-100 p-3 text-center">
            <p className="text-xs font-medium text-red-700">Rejected</p>
            <p className="text-xl font-bold text-red-900 mt-1">{counts.rejected}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
