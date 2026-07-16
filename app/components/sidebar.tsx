"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/transactions/new", label: "New Transaction", icon: "point_of_sale" },
  { href: "/transactions", label: "History", icon: "history" },
  { href: "/services", label: "Services", icon: "settings_suggest" },
  { href: "/inventory", label: "Inventory", icon: "inventory_2" },
  { href: "/expenses", label: "Expenses", icon: "payments" },
  { href: "/reports", label: "Reports", icon: "assessment" },
];

const SUPERADMIN_ITEMS = [
  { href: "/admin/reports", label: "System Reports", icon: "insights" },
  { href: "/admin/users", label: "Admin Mgmt", icon: "admin_panel_settings" },
  { href: "/admin/activity", label: "Activity Log", icon: "list_alt" },
];

export function Sidebar({
  role,
  name,
}: {
  role: "admin" | "superadmin";
  name: string;
}) {
  const pathname = usePathname();
  const items = role === "superadmin" ? [...NAV_ITEMS, ...SUPERADMIN_ITEMS] : NAV_ITEMS;
  const initials = name
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <aside className="hidden md:flex flex-col w-[260px] h-screen fixed left-0 top-0 bg-white border-r border-outline-variant shadow-sm z-50 overflow-y-auto no-print">
      <div className="p-6">
        <h1 className="font-headline-md text-headline-md font-bold text-primary">
          Swats Cyber Services
        </h1>
      </div>
      <nav className="flex-1 px-2 space-y-1">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={
                active
                  ? "flex items-center gap-3 px-4 py-3 bg-secondary-fixed text-on-secondary-fixed-variant border-l-4 border-secondary font-label-bold transition-all"
                  : "flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-container-low transition-all"
              }
            >
              <span className="material-symbols-outlined">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="p-4 mt-auto">
        <div className="flex items-center gap-3 p-3 bg-surface-container-low rounded-lg">
          <div className="w-10 h-10 rounded-full bg-primary-fixed-dim flex items-center justify-center text-primary font-bold">
            {initials}
          </div>
          <div>
            <p className="font-label-bold text-on-surface">{name}</p>
            <p className="text-xs text-on-surface-variant capitalize">{role}</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
