"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, MapPin, Snowflake, Star, Sun, Layers } from "lucide-react";
import { type Court, formatCurrency, surfaceLabel } from "@/types/booking";

export function CourtCard({ court }: { court: Court }) {
  const [imgError, setImgError] = useState(false);

  return (
    <Link
      href={`/courts/${court.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg hover:shadow-emerald-900/5"
    >
      {/* Image Header */}
      <div className="relative h-48 w-full overflow-hidden bg-slate-900">
        {!imgError ? (
          <img
            src={court.imageUrl}
            alt={court.name}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-900 via-slate-900 to-emerald-950 text-emerald-300">
            <span className="font-display text-lg font-bold tracking-wide">
              {court.venueName}
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />

        {/* Top Badges */}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-sm backdrop-blur-sm">
            {court.isIndoor ? (
              <>
                <Layers className="h-3 w-3 text-emerald-600" />
                Indoor
              </>
            ) : (
              <>
                <Sun className="h-3 w-3 text-amber-500" />
                Covered Outdoor
              </>
            )}
          </span>
          {court.hasAc && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/95 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
              <Snowflake className="h-3 w-3" />
              AC
            </span>
          )}
        </div>

        {/* Rating Badge */}
        <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-slate-950/80 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          <span>{court.rating.toFixed(1)}</span>
          <span className="text-slate-300">({court.reviewCount})</span>
        </div>

        {/* Bottom Surface Overlay */}
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white">
          <span className="rounded-md bg-slate-900/75 px-2 py-0.5 text-[11px] font-medium text-emerald-300 backdrop-blur-sm">
            {surfaceLabel(court.surfaceType)}
          </span>
          <span className="text-xs font-medium text-slate-200">
            {String(court.openHour).padStart(2, "0")}:00 –{" "}
            {String(court.closeHour).padStart(2, "0")}:00
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 transition-colors group-hover:text-emerald-700">
              {court.name}
            </h3>
            <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              {court.venueName} · {court.location}
            </p>
          </div>
        </div>

        <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">
          {court.description}
        </p>

        {/* Amenity Chips */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {court.amenities.slice(0, 3).map((amenity) => (
            <span
              key={amenity}
              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600"
            >
              {amenity}
            </span>
          ))}
          {court.amenities.length > 3 && (
            <span className="rounded-md px-1.5 py-0.5 text-[11px] font-medium text-slate-400">
              +{court.amenities.length - 3} more
            </span>
          )}
        </div>

        {/* Footer Price + CTA */}
        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 mt-5">
          <div>
            <div className="flex items-baseline gap-1">
              <span className="font-display text-lg font-bold text-slate-900">
                {formatCurrency(court.hourlyRateCents)}
              </span>
              <span className="text-xs text-slate-500">/ hr</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Peak {formatCurrency(court.peakRateCents)}/hr
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-emerald-600">
            Book Slot
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
