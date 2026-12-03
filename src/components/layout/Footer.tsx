import React from "react";
import Link from "next/link";
import { ShieldCheck, Zap } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-display font-semibold text-slate-800">
            SmashHub Badminton
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Atomic Double-Booking Guard
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <Zap className="h-3.5 w-3.5 text-amber-500" />
            Instant Slot Confirmation
          </span>
        </div>
        <div className="flex items-center gap-5 text-xs">
          <Link href="/" className="hover:text-slate-800">
            Explore Courts
          </Link>
          <Link href="/bookings" className="hover:text-slate-800">
            My Bookings
          </Link>
          <Link href="/login" className="hover:text-slate-800">
            Player Account
          </Link>
        </div>
      </div>
    </footer>
  );
}
