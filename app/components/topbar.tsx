"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { useSidebar } from "@/components/sidebar-context";

export function Topbar({ title }: { title: string }) {
  const { toggle } = useSidebar();

  return (
    <header className="w-full h-16 fixed top-0 z-30 bg-surface border-b border-outline-variant flex justify-between items-center px-4 md:px-margin-desktop md:w-[calc(100%-260px)] md:ml-[260px] no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={toggle}
          className="md:hidden p-2 -ml-2 hover:bg-surface-container rounded-full active:scale-95 transition-transform shrink-0"
          aria-label="Open menu"
        >
          <span className="material-symbols-outlined">menu</span>
        </button>
        <h2 className="text-lg font-bold text-primary truncate">{title}</h2>
      </div>
      <div className="flex items-center gap-2 md:gap-4 shrink-0">
        <Link
          href="/transactions/new"
          className="hidden md:flex items-center gap-2 px-4 py-2 bg-secondary text-on-secondary rounded-lg text-sm font-semibold hover:opacity-90 active:scale-95 transition-all"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          New Transaction
        </Link>
        <Link
          href="/transactions/new"
          className="md:hidden p-2 hover:bg-surface-container rounded-full active:scale-95 transition-transform"
          aria-label="New transaction"
        >
          <span className="material-symbols-outlined">add_circle</span>
        </Link>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="p-2 hover:bg-surface-container rounded-full active:scale-95 transition-transform"
          title="Sign out"
        >
          <span className="material-symbols-outlined">logout</span>
        </button>
      </div>
    </header>
  );
}
