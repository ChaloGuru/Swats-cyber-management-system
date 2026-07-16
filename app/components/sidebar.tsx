"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSidebar } from "@/components/sidebar-context";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/transactions/new", label: "New Transaction", icon: "point_of_sale" },
  { href: "/transactions", label: "History", icon: "history" },
  { href: "/services", label: "Services", icon: "settings_suggest" },
  { href: "/inventory", label: "Inventory", icon: "inventory_2" },
  { href: "/expenses", label: "Expenses", icon: "payments" },
  { href: "/reports", label: "Reports", icon: "assessment" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

const SUPERADMIN_ITEMS = [
  { href: "/admin/reports", label: "System Reports", icon: "insights" },
  { href: "/admin/users", label: "Admin Mgmt", icon: "admin_panel_settings" },
  { href: "/admin/activity", label: "Activity Log", icon: "list_alt" },
  { href: "/admin/settings", label: "Company Settings", icon: "domain" },
];

export function Sidebar({
  role,
  name,
  avatarUrl,
  companyLogoUrl,
}: {
  role: "admin" | "superadmin";
  name: string;
  avatarUrl?: string | null;
  companyLogoUrl?: string | null;
}) {
  const pathname = usePathname();
  const { open, close } = useSidebar();
  const items = role === "superadmin" ? [...NAV_ITEMS, ...SUPERADMIN_ITEMS] : NAV_ITEMS;
  const initials = name
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden no-print"
          onClick={close}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed left-0 top-0 flex flex-col w-[260px] h-screen bg-white border-r border-outline-variant shadow-sm z-50 overflow-y-auto no-print
          transition-transform duration-200 ease-in-out
          ${open ? "translate-x-0" : "-translate-x-full"} md:translate-x-0`}
      >
        <div className="p-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {companyLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={companyLogoUrl} alt="" className="w-8 h-8 rounded object-contain shrink-0" />
            ) : null}
            <h1 className="text-lg font-bold text-primary leading-tight truncate">
              Swats Cyber Services
            </h1>
          </div>
          <button
            onClick={close}
            className="md:hidden p-1 text-on-surface-variant hover:text-on-surface"
            aria-label="Close menu"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <nav className="flex-1 px-2 space-y-1">
          {items.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={close}
                className={
                  active
                    ? "flex items-center gap-3 px-4 py-3 bg-secondary-fixed text-on-secondary-fixed-variant border-l-4 border-secondary text-sm font-semibold transition-all"
                    : "flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-container-low text-sm transition-all"
                }
              >
                <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="p-4 mt-auto">
          <Link
            href="/settings"
            onClick={close}
            className="flex items-center gap-3 p-3 bg-surface-container-low hover:bg-surface-container rounded-lg transition-colors"
          >
            <div className="w-10 h-10 shrink-0 rounded-full bg-primary-fixed-dim flex items-center justify-center text-primary font-bold text-sm overflow-hidden">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                initials
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-on-surface truncate">{name}</p>
              <p className="text-xs text-on-surface-variant capitalize">{role}</p>
            </div>
          </Link>
        </div>
      </aside>
    </>
  );
}
