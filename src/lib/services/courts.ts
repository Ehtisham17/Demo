import {
  createServerSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import { getMergedBookings, getMemoryStore } from "@/lib/services/store";
import {
  CANCELLATION_CUTOFF_HOURS,
  type Court,
  type CourtAvailabilityResponse,
  formatHourRange,
  isPeakHour,
  PEAK_END_HOUR,
  PEAK_START_HOUR,
  type SurfaceType,
  type TimeSlot,
} from "@/types/booking";

interface SupabaseCourtRow {
  id: string;
  slug: string;
  name: string;
  venue_name: string;
  location: string;
  description: string;
  surface_type: SurfaceType;
  is_indoor: boolean;
  has_ac: boolean;
  hourly_rate_cents: number;
  peak_rate_cents: number;
  open_hour: number;
  close_hour: number;
  amenities: string[];
  image_url: string;
  rating: number;
  review_count: number;
  is_active: boolean;
}

function mapSupabaseCourt(row: SupabaseCourtRow): Court {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    venueName: row.venue_name,
    location: row.location,
    description: row.description,
    surfaceType: row.surface_type,
    isIndoor: row.is_indoor,
    hasAc: row.has_ac,
    hourlyRateCents: row.hourly_rate_cents,
    peakRateCents: row.peak_rate_cents,
    openHour: row.open_hour,
    closeHour: row.close_hour,
    amenities: row.amenities ?? [],
    imageUrl: row.image_url,
    rating: Number(row.rating),
    reviewCount: row.review_count ?? 0,
    isActive: row.is_active,
  };
}

export interface CourtFiltersQuery {
  q?: string;
  surface?: string;
  indoorOnly?: boolean;
  acOnly?: boolean;
}

export async function listCourts(filters: CourtFiltersQuery = {}): Promise<Court[]> {
  let courts: Court[];

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from("courts")
        .select("*")
        .eq("is_active", true)
        .order("name", { ascending: true });

      if (!error && data && data.length > 0) {
        courts = (data as SupabaseCourtRow[]).map(mapSupabaseCourt);
      } else {
        courts = getMemoryStore().courts;
      }
    } catch {
      courts = getMemoryStore().courts;
    }
  } else {
    courts = getMemoryStore().courts;
  }

  return courts.filter((court) => {
    if (!court.isActive) return false;
    if (filters.surface && filters.surface !== "all" && court.surfaceType !== filters.surface) {
      return false;
    }
    if (filters.indoorOnly && !court.isIndoor) {
      return false;
    }
    if (filters.acOnly && !court.hasAc) {
      return false;
    }
    if (filters.q) {
      const term = filters.q.toLowerCase();
      const haystack = `${court.name} ${court.venueName} ${court.location} ${court.description} ${court.amenities.join(" ")}`.toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    return true;
  });
}

export async function getCourtByIdOrSlug(idOrSlug: string): Promise<Court | null> {
  const courts = await listCourts();
  return courts.find((c) => c.id === idOrSlug || c.slug === idOrSlug) ?? null;
}

export async function getCourtAvailability(
  courtIdOrSlug: string,
  dateStr: string,
  clientToday?: string,
  clientHour?: number
): Promise<CourtAvailabilityResponse | null> {
  const court = await getCourtByIdOrSlug(courtIdOrSlug);
  if (!court) return null;

  const bookedHours = new Set<number>();

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from("bookings")
        .select("start_hour")
        .eq("court_id", court.id)
        .eq("booking_date", dateStr)
        .neq("status", "cancelled");

      if (!error && data) {
        for (const row of data as { start_hour: number }[]) {
          bookedHours.add(row.start_hour);
        }
      }
    } catch {
      // Fallback to merged store below
    }
  }

  // Merge in-memory + cookie bookings (active when not using Supabase or as supplemental state)
  const mergedBookings = await getMergedBookings();
  for (const booking of mergedBookings) {
    if (
      booking.courtId === court.id &&
      booking.bookingDate === dateStr &&
      booking.status !== "cancelled"
    ) {
      bookedHours.add(booking.startHour);
    }
  }

  const now = new Date();
  const refDate = clientToday || now.toISOString().slice(0, 10);
  const refHour = typeof clientHour === "number" && !Number.isNaN(clientHour)
    ? clientHour
    : now.getUTCHours();

  const slots: TimeSlot[] = [];
  for (let hour = court.openHour; hour < court.closeHour; hour++) {
    const isBooked = bookedHours.has(hour);
    const isPastDate = dateStr < refDate;
    const isPastHourToday = dateStr === refDate && hour <= refHour;
    const peak = isPeakHour(hour);
    const priceCents = peak ? court.peakRateCents : court.hourlyRateCents;

    let status: TimeSlot["status"] = "available";
    if (isBooked) {
      status = "booked";
    } else if (isPastDate || isPastHourToday) {
      status = "past";
    }

    slots.push({
      startHour: hour,
      endHour: hour + 1,
      startIso: `${dateStr}T${String(hour).padStart(2, "0")}:00:00.000Z`,
      endIso: `${dateStr}T${String(hour + 1).padStart(2, "0")}:00:00.000Z`,
      label: formatHourRange(hour),
      status,
      isPeak: peak,
      priceCents,
    });
  }

  return {
    court,
    date: dateStr,
    slots,
    cancellationCutoffHours: CANCELLATION_CUTOFF_HOURS,
    peakHoursLabel: `${String(PEAK_START_HOUR).padStart(2, "0")}:00 – ${String(PEAK_END_HOUR).padStart(2, "0")}:00`,
  };
}
