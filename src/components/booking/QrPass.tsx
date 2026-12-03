"use client";

import React from "react";
import { QrCode } from "lucide-react";

/**
 * Generates a deterministic 9x9 visual check-in matrix from a booking code
 * so court check-in passes render crisply without external image requests.
 */
export function QrPass({
  bookingCode,
  courtName,
  dateLabel,
  timeLabel,
}: {
  bookingCode: string;
  courtName: string;
  dateLabel: string;
  timeLabel: string;
}) {
  const size = 11;
  let hash = 0;
  for (let i = 0; i < bookingCode.length; i++) {
    hash = (hash * 31 + bookingCode.charCodeAt(i)) >>> 0;
  }

  const cells: boolean[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      // Finder corners
      const topLeft = r < 3 && c < 3;
      const topRight = r < 3 && c >= size - 3;
      const bottomLeft = r >= size - 3 && c < 3;
      if (topLeft || topRight || bottomLeft) {
        cells.push(true);
      } else {
        const bit = ((hash >> ((r * size + c) % 24)) ^ (r * 7 + c * 13)) & 1;
        cells.push(bit === 1);
      }
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center justify-between border-b border-dashed border-slate-300 pb-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
            Arena Check-In Pass
          </p>
          <p className="font-display text-lg font-bold tracking-wider text-slate-900">
            {bookingCode}
          </p>
        </div>
        <QrCode className="h-5 w-5 text-slate-400" />
      </div>

      <div className="mt-4 flex items-center gap-4">
        <div className="grid shrink-0 grid-cols-11 gap-0.5 rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
          {cells.map((filled, idx) => (
            <div
              key={idx}
              className={`h-2 w-2 rounded-[1px] ${
                filled ? "bg-slate-900" : "bg-slate-100"
              }`}
            />
          ))}
        </div>
        <div className="min-w-0 text-xs">
          <p className="truncate font-semibold text-slate-900">{courtName}</p>
          <p className="mt-1 text-slate-600">{dateLabel}</p>
          <p className="font-semibold text-emerald-700">{timeLabel}</p>
          <p className="mt-1.5 text-[11px] text-slate-400">
            Scan at SmashHub kiosk 10 mins prior
          </p>
        </div>
      </div>
    </div>
  );
}
