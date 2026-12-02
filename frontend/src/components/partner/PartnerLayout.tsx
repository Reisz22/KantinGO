import { LogOut, Store } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { PARTNER_NAV_ITEMS } from "./partnerNavConfig";
import { getAuthUser } from "../../lib/auth";
import { useLogout } from "../../lib/useLogout";
import logoUrl from "../../../logo_KantinGO.png";

export default function PartnerLayout() {
  const authUser = getAuthUser();
  const handleLogout = useLogout();

  return (
    <div className="min-h-dvh bg-surface text-navy font-sans antialiased flex flex-col overflow-x-hidden">
      {/* TopNav untuk desktop (md ke atas) & header ringkas di mobile */}
      <header className="sticky top-0 z-40 w-full bg-primary text-white border-b border-primary/20 shadow-md">
        <div className="w-full max-w-6xl mx-auto px-4 md:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src={logoUrl} alt="KantinGO" className="w-8 h-8 object-contain shrink-0 bg-white rounded-lg p-0.5" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-black text-base text-white tracking-tight truncate">
                  Kantin<span className="text-lime">GO</span>
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-lime text-navy">
                  Mitra
                </span>
              </div>
              <p className="text-[11px] text-white/80 truncate flex items-center gap-1">
                <Store className="w-3 h-3 shrink-0" />
                <span className="truncate">{authUser?.warung?.name || "Warung Mitra"}</span>
              </p>
            </div>
          </div>

          <nav aria-label="Navigasi Mitra Desktop" className="hidden md:flex items-center gap-1.5">
            {PARTNER_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-sm transition-all ${
                      isActive
                        ? "text-lime bg-white/10 font-semibold"
                        : "text-white/80 hover:text-white hover:bg-white/5 font-medium"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className={`w-4 h-4 ${isActive ? "text-lime" : ""}`} />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-white/20 bg-white/10 text-xs font-bold text-white hover:bg-rose-500/90 hover:border-rose-400 transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-12">
        <Outlet />
      </main>

      {/* BottomNav khusus mitra (hanya tampil di bawah md) */}
      <nav
        aria-label="Navigasi Bawah Mitra"
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-[0_-4px_20px_-6px_rgba(12,18,46,0.08)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="max-w-lg mx-auto grid grid-cols-5 h-16 px-1">
          {PARTNER_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                    isActive ? "text-primary" : "text-navy/55 hover:text-navy"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div
                      className={`p-1.5 rounded-xl transition-all ${
                        isActive ? "bg-blue-50 text-primary" : ""
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="leading-none">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
