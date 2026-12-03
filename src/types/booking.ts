import { z } from "zod";

export type SurfaceType = "synthetic_mat" | "hardwood" | "acrylic";

export interface Court {
  id: string;
  slug: string;
  name: string;
  venueName: string;
  location: string;
  description: string;
  surfaceType: SurfaceType;
  isIndoor: boolean;
  hasAc: boolean;
  hourlyRateCents: number;
  peakRateCents: number;
  openHour: number; // 24h integer e.g. 6
  closeHour: number; // 24h integer e.g. 22
  amenities: string[];
  imageUrl: string;
  rating: number;
  reviewCount: number;
  isActive: boolean;
}

export type SlotStatus = "available" | "booked" | "past";

export interface TimeSlot {
  startHour: number;
  endHour: number;
  startIso: string;
  endIso: string;
  label: string; // e.g. "06:00 - 07:00"
  status: SlotStatus;
  isPeak: boolean;
  priceCents: number;
}

export interface CourtAvailabilityResponse {
  court: Court;
  date: string; // YYYY-MM-DD
  slots: TimeSlot[];
  cancellationCutoffHours: number;
  peakHoursLabel: string;
}

export type BookingStatus = "confirmed" | "cancelled";

export interface Booking {
  id: string;
  bookingCode: string;
  courtId: string;
  courtName: string;
  venueName: string;
  courtSurface: SurfaceType;
  courtImageUrl: string;
  userId: string;
  userName: string;
  userEmail: string;
  bookingDate: string; // YYYY-MM-DD
  startHour: number;
  endHour: number;
  startTime: string; // ISO
  endTime: string; // ISO
  addonRacketCount: number;
  addonShuttleTube: boolean;
  totalPriceCents: number;
  status: BookingStatus;
  createdAt: string;
  cancelledAt?: string | null;
}

export interface DemoUser {
  id: string;
  name: string;
  email: string;
  skillLevel: "Beginner" | "Intermediate" | "Competitive";
}

export const CreateBookingSchema = z.object({
  courtId: z.string().min(1, "Court is required"),
  bookingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)"),
  startHour: z.number().int().min(0).max(23),
  addonRacketCount: z.number().int().min(0).max(4).default(0),
  addonShuttleTube: z.boolean().default(false),
});

export type CreateBookingInput = z.infer<typeof CreateBookingSchema>;

export const RACKET_RENTAL_CENTS = 400; // $4 per racket
export const SHUTTLE_TUBE_CENTS = 800; // $8 per tube
export const CANCELLATION_CUTOFF_HOURS = 2;
export const PEAK_START_HOUR = 18;
export const PEAK_END_HOUR = 21; // 18:00-21:00 (slots starting at 18, 19, 20)

export function isPeakHour(startHour: number): boolean {
  return startHour >= PEAK_START_HOUR && startHour < PEAK_END_HOUR;
}

export function formatCurrency(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function formatHourRange(startHour: number): string {
  const pad = (h: number) => `${String(h).padStart(2, "0")}:00`;
  return `${pad(startHour)} – ${pad(startHour + 1)}`;
}

export function surfaceLabel(surface: SurfaceType): string {
  switch (surface) {
    case "synthetic_mat":
      return "BWF Pro Synthetic Mat";
    case "hardwood":
      return "Maple Hardwood";
    case "acrylic":
      return "Cushioned Acrylic";
  }
}
