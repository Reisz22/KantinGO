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
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={logoUrl}
            alt="KantinGO"
            className="w-9 h-9 rounded-xl object-contain bg-primary/10 p-1 shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-900 text-sm sm:text-base truncate">
                KantinGO Admin
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                <ShieldCheck className="w-3 h-3" />
                Admin
              </span>
            </div>
            <p className="text-xs text-slate-500 truncate">
              {authUser?.name || "Administrator"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-colors cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar</span>
        </button>
      </header>

      <nav className="bg-white border-b border-slate-200 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto flex gap-2 overflow-x-auto py-2">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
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

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6">
        <Outlet />
      </main>
    </div>
  );
}
