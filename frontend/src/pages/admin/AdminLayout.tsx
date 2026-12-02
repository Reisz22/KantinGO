import { LogOut, ShieldCheck, Store, BarChart3 } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { getAuthUser } from "../../lib/auth";
import { useLogout } from "../../lib/useLogout";
import logoUrl from "../../../logo_KantinGO.png";

const ADMIN_NAV_ITEMS = [
  { to: "/admin", label: "Pengajuan Mitra", icon: Store, end: true },
  { to: "/admin/summary", label: "Ringkasan", icon: BarChart3, end: false },
];

export default function AdminLayout() {
  const authUser = getAuthUser();
  const handleLogout = useLogout();

  return (
    <div className="min-h-dvh bg-surface text-navy font-sans antialiased flex flex-col">
      <header className="sticky top-0 z-40 w-full bg-primary text-white border-b border-primary/20 shadow-md">
        <div className="w-full max-w-6xl mx-auto px-4 md:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={logoUrl}
              alt="KantinGO"
              className="w-8 h-8 rounded-lg object-contain bg-white p-0.5 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-black text-base text-white tracking-tight truncate">
                  Kantin<span className="text-lime">GO</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-lime text-navy">
                  <ShieldCheck className="w-3 h-3" />
                  Admin
                </span>
              </div>
              <p className="text-[11px] text-white/80 truncate">
                {authUser?.name || "Administrator"}
              </p>
            </div>
          </div>

          <nav aria-label="Navigasi Admin Desktop" className="hidden md:flex items-center gap-1.5">
            {ADMIN_NAV_ITEMS.map((item) => {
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

      <nav aria-label="Navigasi Admin Mobile" className="md:hidden bg-white border-b border-slate-200 px-4">
        <div className="flex gap-2 overflow-x-auto py-2">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-primary text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100"
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-6">
        <Outlet />
      </main>
    </div>
  );
}
