"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import {
  AlertTriangle,
  CalendarX2,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  QrCode,
  Sparkles,
  Ticket,
  X,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProviders";
import { QrPass } from "@/components/booking/QrPass";
import { cn } from "@/lib/utils";
import {
  type Booking,
  CANCELLATION_CUTOFF_HOURS,
  formatCurrency,
  formatHourRange,
  surfaceLabel,
} from "@/types/booking";

export function MyBookingsClient({
  initialBookings,
}: {
  initialBookings: Booking[];
}) {
  const { user, signInDemo, authLoading, toast } = useApp();
  const [bookings, setBookings] = useState<Booking[]>(initialBookings);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"upcoming" | "cancelled" | "all">("upcoming");
  const [passModalBooking, setPassModalBooking] = useState<Booking | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!user) {
      setBookings([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/bookings", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { bookings: Booking[] };
        setBookings(data.bookings);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const filtered = useMemo(() => {
    if (tab === "upcoming") {
      return bookings.filter((b) => b.status === "confirmed");
    }
    if (tab === "cancelled") {
      return bookings.filter((b) => b.status === "cancelled");
    }
    return bookings;
  }, [bookings, tab]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancellingId(cancelTarget.id);
    try {
      const res = await fetch(`/api/bookings/${cancelTarget.id}/cancel`, {
        method: "PATCH",
      });
      const payload = (await res.json()) as {
        booking?: Booking;
        error?: string;
      };
      if (!res.ok) {
        toast({
          title: "Cannot cancel booking",
          description: payload.error || "Please try again.",
          type: "error",
        });
        return;
      }

      if (payload.booking) {
        setBookings((prev) =>
          prev.map((b) => (b.id === payload.booking!.id ? payload.booking! : b))
        );
        toast({
          title: "Booking cancelled",
          description: `Slot ${formatHourRange(cancelTarget.startHour)} is now released for other players.`,
          type: "success",
        });
      }
      setCancelTarget(null);
    } finally {
      setCancellingId(null);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <Ticket className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">
            Sign in to view your court bookings
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Access your upcoming match passes, check-in QR codes, and instant
            slot cancellations.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              disabled={authLoading}
              onClick={() => signInDemo("demo-user-alex")}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Sparkles className="h-4 w-4" />
              Instant Demo Login (Alex Chen)
            </button>
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Choose Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Player Dashboard · {user.name}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage reservations, view arena check-in passes, or release unused slots.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-600"
        >
          + Book New Court
        </Link>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex items-center gap-2 border-b border-slate-200 pb-3">
        {(
          [
            {
              key: "upcoming",
              label: "Confirmed",
              count: bookings.filter((b) => b.status === "confirmed").length,
            },
            {
              key: "cancelled",
              label: "Cancelled",
              count: bookings.filter((b) => b.status === "cancelled").length,
            },
            { key: "all", label: "All", count: bookings.length },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition",
              tab === item.key
                ? "bg-emerald-50 text-emerald-800"
                : "text-slate-600 hover:bg-slate-100"
            )}
          >
            {item.label}
            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700 shadow-sm">
              {item.count}
            </span>
          </button>
        ))}
      </div>

      {/* Bookings List */}
      {loading ? (
        <div className="mt-6 space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-2xl bg-slate-200/70"
            />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="mt-6 space-y-4">
          {filtered.map((booking) => {
            const isConfirmed = booking.status === "confirmed";
            const dateLabel = format(
              parseISO(booking.bookingDate),
              "EEE, MMM d, yyyy"
            );
            const timeLabel = formatHourRange(booking.startHour);

            return (
              <div
                key={booking.id}
                className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-800">
                      {booking.bookingCode}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase",
                        isConfirmed
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-500"
                      )}
                    >
                      {isConfirmed ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <CalendarX2 className="h-3 w-3" />
                      )}
                      {booking.status}
                    </span>
                    <span className="text-xs text-slate-400">
                      {surfaceLabel(booking.courtSurface)}
                    </span>
                  </div>

                  <h2 className="font-display text-lg font-bold text-slate-900">
                    {booking.courtName}
                  </h2>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {booking.venueName}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                      <Clock className="h-3.5 w-3.5 text-emerald-600" />
                      {dateLabel} · {timeLabel}
                    </span>
                  </div>

                  {(booking.addonRacketCount > 0 || booking.addonShuttleTube) && (
                    <p className="text-[11px] text-slate-500">
                      Add-ons:{" "}
                      {[
                        booking.addonRacketCount > 0
                          ? `${booking.addonRacketCount} Racket(s)`
                          : null,
                        booking.addonShuttleTube ? "1 Shuttle Tube" : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-start gap-3 border-t border-slate-100 pt-4 sm:items-end sm:border-t-0 sm:pt-0">
                  <p className="font-display text-xl font-bold text-slate-900">
                    {formatCurrency(booking.totalPriceCents)}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {isConfirmed && (
                      <>
                        <button
                          type="button"
                          onClick={() => setPassModalBooking(booking)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <QrCode className="h-3.5 w-3.5 text-emerald-600" />
                          Check-In Pass
                        </button>
                        <button
                          type="button"
                          onClick={() => setCancelTarget(booking)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          Cancel Slot
                        </button>
                      </>
                    )}
                    {!isConfirmed && (
                      <Link
                        href={`/courts/${booking.courtId}`}
                        className="inline-flex items-center rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
                      >
                        Rebook Court
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Ticket className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 font-display text-lg font-semibold text-slate-800">
            No {tab === "all" ? "" : tab} bookings found
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Explore our BWF-grade courts and reserve your next match in seconds.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Browse Courts
          </Link>
        </div>
      )}

      {/* Check-in Pass Modal */}
      {passModalBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Arena Check-In Pass
              </h3>
              <button
                type="button"
                onClick={() => setPassModalBooking(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4">
              <QrPass
                bookingCode={passModalBooking.bookingCode}
                courtName={passModalBooking.courtName}
                dateLabel={format(
                  parseISO(passModalBooking.bookingDate),
                  "EEE, MMM d, yyyy"
                )}
                timeLabel={formatHourRange(passModalBooking.startHour)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Cancel reservation {cancelTarget.bookingCode}?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  You are cancelling{" "}
                  <span className="font-semibold text-slate-900">
                    {cancelTarget.courtName}
                  </span>{" "}
                  on{" "}
                  <span className="font-semibold text-slate-900">
                    {cancelTarget.bookingDate} ({formatHourRange(cancelTarget.startHour)})
                  </span>
                  . Free cancellation applies up to {CANCELLATION_CUTOFF_HOURS} hours
                  before start, and this slot will immediately open for other players.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                disabled={Boolean(cancellingId)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Keep Booking
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={Boolean(cancellingId)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {cancellingId && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Yes, Cancel Slot
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
