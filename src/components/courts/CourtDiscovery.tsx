"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  CheckCircle2,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Users,
} from "lucide-react";
import { CourtCard } from "@/components/courts/CourtCard";
import { cn } from "@/lib/utils";
import type { Court, SurfaceType } from "@/types/booking";

export function CourtDiscovery({ initialCourts }: { initialCourts: Court[] }) {
  const [query, setQuery] = useState("");
  const [surface, setSurface] = useState<SurfaceType | "all">("all");
  const [acOnly, setAcOnly] = useState(false);
  const [indoorOnly, setIndoorOnly] = useState(false);

  const filteredCourts = useMemo(() => {
    return initialCourts.filter((court) => {
      if (surface !== "all" && court.surfaceType !== surface) return false;
      if (acOnly && !court.hasAc) return false;
      if (indoorOnly && !court.isIndoor) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const text = `${court.name} ${court.venueName} ${court.location} ${court.amenities.join(" ")}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [initialCourts, query, surface, acOnly, indoorOnly]);

  const surfaceTabs: { value: SurfaceType | "all"; label: string }[] = [
    { value: "all", label: "All Surfaces" },
    { value: "synthetic_mat", label: "BWF Synthetic Mat" },
    { value: "hardwood", label: "Maple Hardwood" },
    { value: "acrylic", label: "Cushioned Acrylic" },
  ];

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-slate-950 text-white">
        <div className="court-grid-pattern absolute inset-0 opacity-60" />
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-teal-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                Live Court Availability · Instant Confirmation
              </div>
              <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
                Reserve BWF-Grade{" "}
                <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
                  Badminton Courts
                </span>{" "}
                in Seconds.
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
                Browse climate-controlled indoor arenas, check real-time 60-minute slots,
                add rackets or shuttle tubes, and lock in your court with zero double-booking risk.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  Atomic Overlap Protection
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarClock className="h-4 w-4 text-emerald-400" />
                  Free Cancellation (2h+ notice)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-emerald-400" />
                  Doubles Cost-Split Calculator
                </span>
              </div>
            </div>

            {/* Quick Highlight Stats */}
            <div className="grid grid-cols-3 gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md sm:gap-5">
              <div>
                <p className="font-display text-2xl font-bold text-white">
                  {initialCourts.length}
                </p>
                <p className="text-[11px] text-slate-400">Pro Courts</p>
              </div>
              <div className="border-l border-white/10 pl-3 sm:pl-5">
                <p className="font-display text-2xl font-bold text-emerald-400">
                  100%
                </p>
                <p className="text-[11px] text-slate-400">Conflict-Free</p>
              </div>
              <div className="border-l border-white/10 pl-3 sm:pl-5">
                <p className="font-display text-2xl font-bold text-white">
                  $14+
                </p>
                <p className="text-[11px] text-slate-400">Hourly Rate</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Toolbar + Grid */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          {/* Search Box */}
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search court, arena, or amenity..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          {/* Surface Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-slate-500">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Surface:
            </span>
            {surfaceTabs.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setSurface(tab.value)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                  surface === tab.value
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Toggles */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAcOnly((v) => !v)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                acOnly
                  ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              )}
            >
              <Snowflake className="h-3.5 w-3.5" />
              AC Only
            </button>
            <button
              type="button"
              onClick={() => setIndoorOnly((v) => !v)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                indoorOnly
                  ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              )}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Indoor
            </button>
          </div>
        </div>

        {/* Results Header */}
        <div className="mt-6 flex items-center justify-between">
          <p className="text-sm font-medium text-slate-600">
            Showing{" "}
            <span className="font-bold text-slate-900">
              {filteredCourts.length}
            </span>{" "}
            {filteredCourts.length === 1 ? "court" : "courts"}
          </p>
          <Link
            href="/bookings"
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
          >
            View My Bookings →
          </Link>
        </div>

        {/* Grid */}
        {filteredCourts.length > 0 ? (
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCourts.map((court) => (
              <CourtCard key={court.id} court={court} />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="font-display text-lg font-semibold text-slate-800">
              No courts match your filters
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try clearing your search or surface filter to see all available arenas.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSurface("all");
                setAcOnly(false);
                setIndoorOnly(false);
              }}
              className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Reset Filters
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
