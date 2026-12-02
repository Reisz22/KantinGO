import { useCallback, useEffect, useState } from "react";
import { Check, Loader2, RefreshCw, Store, X, AlertCircle } from "lucide-react";
import { adminApi, type AdminPartnerApplication } from "../../lib/api";
import { ApiError } from "../../lib/auth";
import {
  AUTO_REFRESH_BACKGROUND_MS,
  useAutoRefresh,
} from "../../lib/useAutoRefresh";

type TabStatus = "pending" | "approved" | "rejected";

const TABS: { key: TabStatus; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
];

export default function AdminPartners() {
  const [activeTab, setActiveTab] = useState<TabStatus>("pending");
  const [items, setItems] = useState<AdminPartnerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const [approveTarget, setApproveTarget] = useState<AdminPartnerApplication | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AdminPartnerApplication | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [modalError, setModalError] = useState("");

  const loadApplications = useCallback(async (status: TabStatus, silent = false) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const data = await adminApi.getPartnerApplications(status);
      setItems(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal memuat data pengajuan mitra.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApplications(activeTab, false);
  }, [activeTab, loadApplications]);

  useAutoRefresh(() => loadApplications(activeTab, true), {
    intervalMs: AUTO_REFRESH_BACKGROUND_MS,
    runOnMount: false,
  });

  const handleConfirmApprove = async () => {
    if (!approveTarget) return;
    setActionLoading(true);
    setModalError("");
    try {
      await adminApi.approvePartner(approveTarget.id);
      setApproveTarget(null);
      await loadApplications(activeTab, true);
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : "Gagal menyetujui mitra.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    const trimmed = rejectReason.trim();
    if (!trimmed) {
      setModalError("Alasan penolakan wajib diisi.");
      return;
    }
    setActionLoading(true);
    setModalError("");
    try {
      await adminApi.rejectPartner(rejectTarget.id, trimmed);
      setRejectTarget(null);
      setRejectReason("");
      await loadApplications(activeTab, true);
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : "Gagal menolak mitra.");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900">Pengajuan Mitra</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Kelola pendaftaran warung mitra KantinGO.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadApplications(activeTab, false)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Muat Ulang</span>
        </button>
      </div>

      <div className="flex gap-2 border-b border-slate-200 pb-2">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === tab.key
                ? "bg-primary text-white"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 flex flex-col items-center justify-center text-slate-500 gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
          <span className="text-sm">Memuat pengajuan mitra...</span>
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center space-y-3">
          <AlertCircle className="w-6 h-6 text-red-600 mx-auto" />
          <p className="text-sm font-medium text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => loadApplications(activeTab, false)}
            className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <Store className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">
            Tidak ada pengajuan dengan status {activeTab}.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-4 shadow-sm"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-bold text-slate-900 text-base">{item.name}</h2>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 capitalize">
                    {item.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  Kantin: <span className="font-medium">{item.canteen?.name || "-"}</span>
                </p>
                <p className="text-xs text-slate-600">
                  Pemilik: <span className="font-medium">{item.owner?.name || "-"}</span>
                </p>
                <p className="text-xs text-slate-500">
                  Tanggal:{" "}
                  {item.created_at
                    ? new Date(item.created_at).toLocaleDateString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })
                    : "-"}
                </p>
                {item.rejection_reason && (
                  <p className="text-xs text-red-600 bg-red-50 rounded-lg px-2.5 py-1.5 mt-2">
                    Alasan: {item.rejection_reason}
                  </p>
                )}
              </div>

              {activeTab === "pending" && (
                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setModalError("");
                      setApproveTarget(item);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Setujui</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModalError("");
                      setRejectReason("");
                      setRejectTarget(item);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    <span>Tolak</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {approveTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Setujui Mitra?</h3>
            <p className="text-xs text-slate-600">
              Warung <span className="font-semibold">{approveTarget.name}</span> akan disetujui
              dan dapat mulai beroperasi.
            </p>
            {modalError && <p className="text-xs text-red-600">{modalError}</p>}
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setApproveTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleConfirmApprove}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl cursor-pointer inline-flex items-center gap-1.5"
              >
                {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Ya, Setujui</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmReject}
            className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl"
          >
            <h3 className="text-base font-bold text-slate-900">Tolak Mitra</h3>
            <p className="text-xs text-slate-600">
              Masukkan alasan penolakan untuk{" "}
              <span className="font-semibold">{rejectTarget.name}</span>.
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              required
              placeholder="Contoh: Dokumen atau informasi warung belum lengkap."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            {modalError && <p className="text-xs text-red-600">{modalError}</p>}
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl cursor-pointer inline-flex items-center gap-1.5"
              >
                {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Konfirmasi Tolak</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
