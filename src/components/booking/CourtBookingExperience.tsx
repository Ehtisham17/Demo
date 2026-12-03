"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { addDays, format, parseISO } from "date-fns";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Info,
  Loader2,
  Lock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProviders";
import { QrPass } from "@/components/booking/QrPass";
import { cn } from "@/lib/utils";
import {
  type Booking,
  CANCELLATION_CUTOFF_HOURS,
  type Court,
  type CourtAvailabilityResponse,
  formatCurrency,
  formatHourRange,
  RACKET_RENTAL_CENTS,
  SHUTTLE_TUBE_CENTS,
  surfaceLabel,
  type TimeSlot,
} from "@/types/booking";

export function CourtBookingExperience({
  court,
  initialAvailability,
}: {
  court: Court;
  initialAvailability: CourtAvailabilityResponse;
}) {
  const { user, signInDemo, toast } = useApp();

  const dateOptions = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(today, i);
      return {
        iso: format(d, "yyyy-MM-dd"),
        dayName: i === 0 ? "Today" : i === 1 ? "Tomorrow" : format(d, "EEE"),
        dayNum: format(d, "d"),
        month: format(d, "MMM"),
      };
    });
  }, []);

  const [selectedDate, setSelectedDate] = useState(dateOptions[0].iso);
  const [availability, setAvailability] =
    useState<CourtAvailabilityResponse>(initialAvailability);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [racketCount, setRacketCount] = useState(0);
  const [shuttleTube, setShuttleTube] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [imgError, setImgError] = useState(false);

  const fetchAvailability = useCallback(
    async (dateStr: string) => {
      setLoadingSlots(true);
      setConflictError(null);
      try {
        const now = new Date();
        const clientToday = format(now, "yyyy-MM-dd");
        const clientHour = now.getHours();
        const res = await fetch(
          `/api/courts/${court.id}/availability?date=${dateStr}&clientToday=${clientToday}&clientHour=${clientHour}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = (await res.json()) as CourtAvailabilityResponse;
          setAvailability(data);
        }
      } finally {
        setLoadingSlots(false);
      }
    },
    [court.id]
  );

  // Sync client-timezone past slots on initial mount
  useEffect(() => {
    fetchAvailability(selectedDate);
  }, [fetchAvailability, selectedDate]);

  const handleDateChange = (dateIso: string) => {
    setSelectedDate(dateIso);
    setSelectedSlot(null);
    setConfirmedBooking(null);
  };

  const addonTotalCents =
    racketCount * RACKET_RENTAL_CENTS + (shuttleTube ? SHUTTLE_TUBE_CENTS : 0);
  const totalPriceCents = (selectedSlot?.priceCents ?? 0) + addonTotalCents;
  const splitPerPlayerCents = Math.round(totalPriceCents / 4);

  const availableCount = availability.slots.filter(
    (s) => s.status === "available"
  ).length;

  const handleConfirmBooking = async () => {
    if (!selectedSlot) return;
    setConflictError(null);
    setSubmitting(true);

    try {
      // Auto sign-in demo player if not signed in yet when clicking one-click confirm
      if (!user) {
        const demoUser = await signInDemo("demo-user-alex");
        if (!demoUser) {
          setSubmitting(false);
          return;
        }
      }

      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courtId: court.id,
          bookingDate: selectedDate,
          startHour: selectedSlot.startHour,
          addonRacketCount: racketCount,
          addonShuttleTube: shuttleTube,
        }),
      });

      const payload = (await res.json()) as {
        booking?: Booking;
        error?: string;
      };

      if (!res.ok) {
        const errMsg = payload.error || "Unable to complete booking.";
        if (res.status === 409) {
          setConflictError(errMsg);
          setSelectedSlot(null);
          await fetchAvailability(selectedDate);
        }
        toast({
          title: res.status === 409 ? "Slot Unavailable" : "Booking Failed",
          description: errMsg,
          type: "error",
        });
        return;
      }

      if (payload.booking) {
        setConfirmedBooking(payload.booking);
        setSelectedSlot(null);
        await fetchAvailability(selectedDate);
        toast({
          title: `Confirmed! Code ${payload.booking.bookingCode}`,
          description: `${court.name} reserved for ${payload.booking.bookingDate}`,
          type: "success",
        });
      }
    } catch {
      toast({
        title: "Network Error",
        description: "Please retry booking your slot.",
        type: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-emerald-700"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to all courts
      </Link>

      {/* Top Court Header Card */}
      <div className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="grid lg:grid-cols-12">
          <div className="relative h-64 bg-slate-900 lg:col-span-5 lg:h-auto">
            {!imgError ? (
              <img
                src={court.imageUrl}
                alt={court.name}
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-900 to-slate-900 text-emerald-300">
                <span className="font-display text-xl font-bold">
                  {court.venueName}
                </span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-slate-900">
                {surfaceLabel(court.surfaceType)}
              </span>
              {court.hasAc && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
                  <Snowflake className="h-3.5 w-3.5" />
                  Climate Controlled
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  <MapPin className="h-3.5 w-3.5" />
                  {court.venueName} · {court.location}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {court.rating.toFixed(1)} ({court.reviewCount} reviews)
                </span>
              </div>

              <h1 className="mt-2 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
                {court.name}
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                {court.description}
              </p>

              {/* Facilities */}
              <div className="mt-5 flex flex-wrap gap-2">
                {court.amenities.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    <Check className="h-3 w-3 text-emerald-600" />
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* Pricing & Policy Strip */}
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] font-medium text-slate-500">
                  Standard Rate
                </p>
                <p className="font-display text-lg font-bold text-slate-900">
                  {formatCurrency(court.hourlyRateCents)}
                  <span className="text-xs font-normal text-slate-500">/hr</span>
                </p>
              </div>
              <div className="rounded-xl bg-amber-50/70 p-3">
                <p className="flex items-center gap-1 text-[11px] font-medium text-amber-800">
                  <Flame className="h-3 w-3" />
                  Peak ({availability.peakHoursLabel})
                </p>
                <p className="font-display text-lg font-bold text-amber-900">
                  {formatCurrency(court.peakRateCents)}
                  <span className="text-xs font-normal text-amber-700">/hr</span>
                </p>
              </div>
              <div className="col-span-2 rounded-xl bg-emerald-50/70 p-3 sm:col-span-1">
                <p className="flex items-center gap-1 text-[11px] font-medium text-emerald-800">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Cancellation Policy
                </p>
                <p className="mt-0.5 text-xs font-semibold text-emerald-900">
                  Free up to {CANCELLATION_CUTOFF_HOURS}h before start
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Interactive Booking Grid */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Left: Date & Slot Selection */}
        <div className="space-y-6 lg:col-span-8">
          {/* Date Picker */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                <CalendarDays className="h-5 w-5 text-emerald-600" />
                1. Select Date
              </h2>
              <span className="text-xs font-medium text-slate-500">
                {format(parseISO(selectedDate), "EEEE, MMM d, yyyy")}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-7">
              {dateOptions.map((d) => {
                const active = d.iso === selectedDate;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => handleDateChange(d.iso)}
                    className={cn(
                      "flex flex-col items-center rounded-xl border px-2 py-3 text-center transition",
                      active
                        ? "border-emerald-600 bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                        : "border-slate-200 bg-slate-50/60 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/40"
                    )}
                  >
                    <span
                      className={cn(
                        "text-[10px] font-semibold uppercase tracking-wider",
                        active ? "text-emerald-100" : "text-slate-400"
                      )}
                    >
                      {d.dayName}
                    </span>
                    <span className="mt-0.5 font-display text-lg font-bold">
                      {d.dayNum}
                    </span>
                    <span
                      className={cn(
                        "text-[11px]",
                        active ? "text-emerald-100" : "text-slate-500"
                      )}
                    >
                      {d.month}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Slot Grid */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                  <Clock className="h-5 w-5 text-emerald-600" />
                  2. Choose 1-Hour Slot
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {availableCount} of {availability.slots.length} slots open for{" "}
                  {selectedDate}
                </p>
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full border border-emerald-500 bg-white" />
                  Available
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                  Selected
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  Booked / Past
                </span>
              </div>
            </div>

            {conflictError && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <div>
                  <p className="font-semibold">Slot Conflict Detected</p>
                  <p className="mt-0.5">{conflictError}</p>
                </div>
              </div>
            )}

            {loadingSlots ? (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-20 animate-pulse rounded-xl bg-slate-100"
                  />
                ))}
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {availability.slots.map((slot) => {
                  const isSelected = selectedSlot?.startHour === slot.startHour;
                  const disabled = slot.status !== "available";

                  return (
                    <button
                      key={slot.startHour}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        setSelectedSlot(slot);
                        setConfirmedBooking(null);
                      }}
                      className={cn(
                        "relative flex flex-col justify-between rounded-xl border p-3.5 text-left transition",
                        isSelected
                          ? "border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                          : slot.status === "available"
                          ? "border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/40"
                          : "cursor-not-allowed border-slate-100 bg-slate-100/80 text-slate-400"
                      )}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={cn(
                            "text-xs font-bold",
                            isSelected
                              ? "text-white"
                              : slot.status === "available"
                              ? "text-slate-900"
                              : "text-slate-400"
                          )}
                        >
                          {slot.label}
                        </span>
                        {slot.status === "booked" && (
                          <Lock className="h-3 w-3 text-slate-400" />
                        )}
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        {slot.status === "available" ? (
                          <>
                            <span
                              className={cn(
                                "font-display text-sm font-bold",
                                isSelected ? "text-white" : "text-emerald-700"
                              )}
                            >
                              {formatCurrency(slot.priceCents)}
                            </span>
                            {slot.isPeak && (
                              <span
                                className={cn(
                                  "rounded px-1.5 py-0.5 text-[9px] font-bold uppercase",
                                  isSelected
                                    ? "bg-white/20 text-white"
                                    : "bg-amber-100 text-amber-800"
                                )}
                              >
                                Peak
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="text-[11px] font-semibold uppercase tracking-wide">
                            {slot.status === "booked" ? "Booked" : "Passed"}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Checkout Summary OR Confirmation Card */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            {confirmedBooking ? (
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      Booking Confirmed
                    </p>
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      You&apos;re on court!
                    </h3>
                  </div>
                </div>

                <QrPass
                  bookingCode={confirmedBooking.bookingCode}
                  courtName={confirmedBooking.courtName}
                  dateLabel={format(
                    parseISO(confirmedBooking.bookingDate),
                    "EEE, MMM d, yyyy"
                  )}
                  timeLabel={formatHourRange(confirmedBooking.startHour)}
                />

                <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Player</span>
                    <span className="font-semibold text-slate-900">
                      {confirmedBooking.userName}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Total Paid</span>
                    <span className="font-bold text-emerald-700">
                      {formatCurrency(confirmedBooking.totalPriceCents)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Status</span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                      {confirmedBooking.status}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <Link
                    href="/bookings"
                    className="inline-flex w-full items-center justify-center rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
                  >
                    View in My Bookings
                  </Link>
                  <button
                    type="button"
                    onClick={() => setConfirmedBooking(null)}
                    className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Book Another Slot
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Booking Summary
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Select a time slot and customize optional gear.
                </p>

                {selectedSlot ? (
                  <div className="mt-5 space-y-5">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                      <p className="text-xs font-semibold text-emerald-800">
                        {format(parseISO(selectedDate), "EEEE, MMM d")}
                      </p>
                      <p className="mt-0.5 font-display text-lg font-bold text-slate-900">
                        {selectedSlot.label}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        {court.name} ·{" "}
                        {selectedSlot.isPeak ? "Peak Hour Rate" : "Standard Rate"}
                      </p>
                    </div>

                    {/* Equipment Add-ons */}
                    <div className="space-y-3 border-t border-slate-100 pt-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Court Add-ons (Optional)
                      </p>

                      {/* Racket stepper */}
                      <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3">
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            Pro Carbon Rackets
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {formatCurrency(RACKET_RENTAL_CENTS)} each
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setRacketCount((c) => Math.max(0, c - 1))
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                            aria-label="Decrease rackets"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-4 text-center text-xs font-bold">
                            {racketCount}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setRacketCount((c) => Math.min(4, c + 1))
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                            aria-label="Increase rackets"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Shuttle tube toggle */}
                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            Feather Shuttle Tube (12 pcs)
                          </p>
                          <p className="text-[11px] text-slate-500">
                            +{formatCurrency(SHUTTLE_TUBE_CENTS)}
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={shuttleTube}
                          onChange={(e) => setShuttleTube(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                      </label>
                    </div>

                    {/* Price Breakdown */}
                    <div className="space-y-2 border-t border-slate-100 pt-4 text-xs">
                      <div className="flex justify-between text-slate-600">
                        <span>Court fee (1 hr)</span>
                        <span className="font-medium text-slate-900">
                          {formatCurrency(selectedSlot.priceCents)}
                        </span>
                      </div>
                      {racketCount > 0 && (
                        <div className="flex justify-between text-slate-600">
                          <span>Rackets × {racketCount}</span>
                          <span className="font-medium text-slate-900">
                            {formatCurrency(racketCount * RACKET_RENTAL_CENTS)}
                          </span>
                        </div>
                      )}
                      {shuttleTube && (
                        <div className="flex justify-between text-slate-600">
                          <span>Feather Shuttle Tube</span>
                          <span className="font-medium text-slate-900">
                            {formatCurrency(SHUTTLE_TUBE_CENTS)}
                          </span>
                        </div>
                      )}
                      <div className="flex items-baseline justify-between border-t border-slate-100 pt-2.5">
                        <span className="text-sm font-bold text-slate-900">
                          Total
                        </span>
                        <span className="font-display text-xl font-bold text-emerald-700">
                          {formatCurrency(totalPriceCents)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-emerald-600" />
                          Doubles split (4 players)
                        </span>
                        <span className="font-bold text-slate-800">
                          {formatCurrency(splitPerPlayerCents)} / player
                        </span>
                      </div>
                    </div>

                    {!user && (
                      <div className="flex items-start gap-2 rounded-xl bg-sky-50 p-3 text-[11px] text-sky-900">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600" />
                        <span>
                          Clicking confirm will sign you in with our instant Demo
                          Player account so you can view & manage your pass.
                        </span>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleConfirmBooking}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Locking Slot...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" />
                          {user
                            ? `Confirm Booking (${formatCurrency(totalPriceCents)})`
                            : `Demo Login & Confirm (${formatCurrency(totalPriceCents)})`}
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                    <Clock className="mx-auto h-7 w-7 text-slate-400" />
                    <p className="mt-2 text-sm font-semibold text-slate-700">
                      No slot selected yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Tap any open green-bordered time slot on the left to preview
                      pricing and reserve instantly.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
