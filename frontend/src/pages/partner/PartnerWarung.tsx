import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ImagePlus,
  Loader2,
  MapPin,
  Save,
  Store,
  Timer,
} from "lucide-react";
import { partnerApi, resolveImageUrl } from "../../lib/api";
import { ApiError, getAuthUser } from "../../lib/auth";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export default function PartnerWarung() {
  const authUser = getAuthUser();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [openingHours, setOpeningHours] = useState("");
  const [location, setLocation] = useState("");
  const [estimatedMinutes, setEstimatedMinutes] = useState("10");
  const [photoPreview, setPhotoPreview] = useState("");
  const [photoFileName, setPhotoFileName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successMsg, setSuccessMsg] = useState("");

  const loadWarung = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const w = await partnerApi.getWarung();
      setName(w.name || "");
      setDescription(w.description || "");
      setOpeningHours(w.opening_hours || "");
      setLocation(w.location || "");
      setEstimatedMinutes(String(w.estimated_minutes ?? 10));
      setPhotoPreview(resolveImageUrl(w.logo_path));
    } catch (err: any) {
      setError(err?.message || "Gagal memuat profil warung.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWarung();
  }, [loadWarung]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setError("");
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Format foto warung harus JPEG, PNG, atau WebP.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Ukuran foto warung maksimal 2MB.");
      return;
    }
    setPhotoFileName(file.name);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError("");
    setFieldErrors({});
    setSuccessMsg("");
    if (!name.trim()) {
      setFieldErrors({ name: "Nama warung wajib diisi." });
      setError("Nama warung wajib diisi.");
      return;
    }

    setSaving(true);
    try {
      await partnerApi.updateWarung({
        name: name.trim(),
        description: description.trim() || null,
        opening_hours: openingHours.trim() || null,
        location: location.trim() || null,
        estimated_minutes: Math.max(1, Number(estimatedMinutes) || 10),
      });
      setSuccessMsg("Profil warung berhasil diperbarui.");
    } catch (err: any) {
      if (err instanceof ApiError && err.status === 422 && err.errors) {
        const mapped: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors)) {
          if (Array.isArray(msgs) && msgs.length > 0) mapped[k] = msgs[0];
        }
        setFieldErrors(mapped);
      }
      setError(err?.message || "Gagal memperbarui profil warung.");
    } finally {
      setSaving(false);
    }
  };

  const approvalStatus = authUser?.warung?.status || "approved";

  return (
    <div className="w-full pb-24 md:pb-12 animate-fadeIn">
      {/* 1. Header Biru Gaya KantinGO */}
      <header className="relative w-full bg-gradient-to-r from-primary via-primary to-blue-bright text-white rounded-b-[2rem] md:rounded-b-none shadow-md">
        <div className="w-full max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pt-6 pb-6 md:pt-8 md:pb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-lime uppercase tracking-wider block">
              Pengaturan Mitra
            </span>
            <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
              Profil Warung
            </h1>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 text-white text-xs font-bold border border-white/20">
            <CheckCircle2 className="w-4 h-4 text-lime" />
            <span>Status: {approvalStatus === "approved" ? "Disetujui" : approvalStatus}</span>
          </span>
        </div>
      </header>

      {/* 2. Konten Utama: 2 Kolom di Desktop */}
      <main className="w-full max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pt-5 md:pt-8 space-y-5">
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

        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Kolom Kiri: Kartu Ringkasan Warung */}
            <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
              <div className="bg-white border border-blue-100 rounded-3xl p-5 sm:p-6 shadow-soft flex items-center gap-4">
                <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl sm:rounded-3xl overflow-hidden bg-surface border-2 border-primary/20 shadow-xs flex items-center justify-center shrink-0">
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt={name || "Foto Warung"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Store className="w-7 h-7 text-primary" />
                  )}
                </div>

                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-black text-navy truncate">
                    {name || "Warung Mitra"}
                  </h2>
                  <p className="text-xs text-navy/60 line-clamp-2 font-medium">
                    {description || "Kelola informasi warung yang dilihat oleh pembeli."}
                  </p>
                  {location && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-primary bg-surface px-2 py-0.5 rounded-md border border-blue-100 mt-1.5">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">{location}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="bg-white border border-blue-100 rounded-3xl p-4 sm:p-5 shadow-soft flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-navy/50 uppercase tracking-wider">
                      Jam Buka
                    </span>
                    <div className="w-8 h-8 rounded-full bg-lime text-navy flex items-center justify-center shadow-xs">
                      <Clock className="w-4 h-4 stroke-[2.25]" />
                    </div>
                  </div>
                  <p className="text-base sm:text-lg font-black text-navy truncate">
                    {openingHours || "Belum diatur"}
                  </p>
                </div>

                <div className="bg-white border border-blue-100 rounded-3xl p-4 sm:p-5 shadow-soft flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-navy/50 uppercase tracking-wider">
                      Estimasi Siap
                    </span>
                    <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-xs">
                      <Timer className="w-4 h-4 stroke-[2.25]" />
                    </div>
                  </div>
                  <p className="text-base sm:text-lg font-black text-navy">
                    {estimatedMinutes || "10"} Menit
                  </p>
                </div>
              </div>
            </div>

            {/* Kolom Kanan: Form Edit Profil Warung */}
            <div className="lg:col-span-7 space-y-2.5">
              <h2 className="text-xs font-bold text-navy/50 uppercase tracking-wider px-1">
                Informasi Warung
              </h2>

              <form
                onSubmit={handleSubmit}
                className="bg-white border border-blue-100 rounded-3xl p-5 md:p-7 shadow-soft space-y-4"
              >
                {/* Foto Warung */}
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl bg-surface border border-blue-100 overflow-hidden flex items-center justify-center shrink-0">
                    {photoPreview ? (
                      <img
                        src={photoPreview}
                        alt={name || "Foto Warung"}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Store className="w-8 h-8 text-primary/50" />
                    )}
                  </div>
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-blue-100 bg-surface hover:border-primary text-xs font-bold text-navy cursor-pointer transition-colors">
                    <ImagePlus className="w-4 h-4 text-primary" />
                    <span>{photoFileName || "Pilih Foto Warung"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-navy mb-1">
                    Nama Warung
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary"
                  />
                  {fieldErrors.name && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.name}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-navy mb-1">
                    Deskripsi Warung
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Ceritakan menu andalan atau keunggulan warung Anda..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary"
                  />
                  {fieldErrors.description && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.description}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-navy mb-1">
                      Jam Buka
                    </label>
                    <input
                      type="text"
                      value={openingHours}
                      onChange={(e) => setOpeningHours(e.target.value)}
                      placeholder="08:00 - 17:00"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary"
                    />
                    {fieldErrors.opening_hours && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.opening_hours}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-navy mb-1">
                      Estimasi Siap (Menit)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={estimatedMinutes}
                      onChange={(e) => setEstimatedMinutes(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary"
                    />
                    {fieldErrors.estimated_minutes && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.estimated_minutes}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-navy mb-1">
                    Lokasi / Nomor Kios
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Contoh: Kios No. 3, Kantin Teknik"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary"
                  />
                  {fieldErrors.location && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.location}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-primary-dark disabled:bg-slate-300 text-white text-xs font-bold shadow-sm cursor-pointer transition-colors"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>Simpan Profil Warung</span>
                </button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
