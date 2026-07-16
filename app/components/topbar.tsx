"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";

export function Topbar({ title }: { title: string }) {
  return (
    <header className="w-full h-16 fixed top-0 z-40 bg-surface border-b border-outline-variant flex justify-between items-center px-4 md:px-margin-desktop md:w-[calc(100%-260px)] md:ml-[260px] no-print">
      <h2 className="font-headline-md text-headline-md font-bold text-primary">{title}</h2>
      <div className="flex items-center gap-4">
        <Link
          href="/transactions/new"
          className="hidden md:flex items-center gap-2 px-4 py-2 bg-secondary text-on-secondary rounded-lg font-label-bold hover:opacity-90 active:scale-95 transition-all"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          New Transaction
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
