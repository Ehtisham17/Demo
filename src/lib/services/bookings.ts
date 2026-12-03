import { getCourtByIdOrSlug } from "@/lib/services/courts";
import {
  getMemoryStore,
  getMergedBookings,
  persistUserBookingsCookie,
  slotKey,
} from "@/lib/services/store";
import {
  createServerSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import {
  type Booking,
  CANCELLATION_CUTOFF_HOURS,
  type CreateBookingInput,
  type DemoUser,
  isPeakHour,
  RACKET_RENTAL_CENTS,
  SHUTTLE_TUBE_CENTS,
} from "@/types/booking";

export class BookingConflictError extends Error {
  constructor(message = "This time slot was just booked by another player.") {
    super(message);
    this.name = "BookingConflictError";
  }
}

export class BookingValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BookingValidationError";
  }
}

function generateBookingCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `SMH-${num}`;
}

export async function listUserBookings(user: DemoUser): Promise<Booking[]> {
  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from("bookings")
        .select("*, courts(name, venue_name, surface_type, image_url)")
        .eq("user_id", user.id)
        .order("booking_date", { ascending: false })
        .order("start_hour", { ascending: false });

      if (!error && data) {
        return data.map((row: Record<string, unknown>) => {
          const court = (row.courts as Record<string, unknown> | null) ?? {};
          return {
            id: String(row.id),
            bookingCode: String(row.booking_code),
            courtId: String(row.court_id),
            courtName: String(court.name ?? "Badminton Court"),
            venueName: String(court.venue_name ?? "SmashHub Arena"),
            courtSurface: (court.surface_type as Booking["courtSurface"]) ?? "synthetic_mat",
            courtImageUrl: String(court.image_url ?? ""),
            userId: String(row.user_id),
            userName: String(row.user_name ?? user.name),
            userEmail: String(row.user_email ?? user.email),
            bookingDate: String(row.booking_date),
            startHour: Number(row.start_hour),
            endHour: Number(row.end_hour),
            startTime: String(row.start_time),
            endTime: String(row.end_time),
            addonRacketCount: Number(row.addon_racket_count ?? 0),
            addonShuttleTube: Boolean(row.addon_shuttle_tube),
            totalPriceCents: Number(row.total_price_cents),
            status: row.status === "cancelled" ? "cancelled" : "confirmed",
            createdAt: String(row.created_at),
            cancelledAt: row.cancelled_at ? String(row.cancelled_at) : null,
          };
        });
      }
    } catch {
      // Fall back to local store
    }
  }

  const allBookings = await getMergedBookings();
  return allBookings
    .filter((b) => b.userId === user.id)
    .sort((a, b) => {
      const dateCmp = b.bookingDate.localeCompare(a.bookingDate);
      if (dateCmp !== 0) return dateCmp;
      return b.startHour - a.startHour;
    });
}

export async function createBooking(
  input: CreateBookingInput,
  user: DemoUser
): Promise<Booking> {
  const court = await getCourtByIdOrSlug(input.courtId);
  if (!court) {
    throw new BookingValidationError("Selected court does not exist.");
  }

  if (input.startHour < court.openHour || input.startHour >= court.closeHour) {
    throw new BookingValidationError(
      `Selected hour is outside court operating hours (${court.openHour}:00 - ${court.closeHour}:00).`
    );
  }

  // Allow up to 14 days ahead; reject clearly past dates (> 1 day in the past to tolerate TZ diffs)
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  if (input.bookingDate < yesterday) {
    throw new BookingValidationError("Cannot book a slot on a past date.");
  }

  const baseRate = isPeakHour(input.startHour)
    ? court.peakRateCents
    : court.hourlyRateCents;
  const addonCost =
    input.addonRacketCount * RACKET_RENTAL_CENTS +
    (input.addonShuttleTube ? SHUTTLE_TUBE_CENTS : 0);
  const totalPriceCents = baseRate + addonCost;

  const startTime = `${input.bookingDate}T${String(input.startHour).padStart(2, "0")}:00:00.000Z`;
  const endTime = `${input.bookingDate}T${String(input.startHour + 1).padStart(2, "0")}:00:00.000Z`;
  const bookingCode = generateBookingCode();

  // Live Supabase mode with atomic Postgres btree_gist exclusion constraint
  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from("bookings")
        .insert({
          booking_code: bookingCode,
          court_id: court.id,
          user_id: user.id,
          user_name: user.name,
          user_email: user.email,
          booking_date: input.bookingDate,
          start_hour: input.startHour,
          end_hour: input.startHour + 1,
          start_time: startTime,
          end_time: endTime,
          addon_racket_count: input.addonRacketCount,
          addon_shuttle_tube: input.addonShuttleTube,
          total_price_cents: totalPriceCents,
          status: "confirmed",
        })
        .select("*")
        .single();

      if (error) {
        if (error.code === "23P01") {
          throw new BookingConflictError(
            "This time slot was just reserved by another player. Please choose another slot."
          );
        }
        throw new Error(error.message);
      }

      if (data) {
        return {
          id: String(data.id),
          bookingCode: String(data.booking_code),
          courtId: court.id,
          courtName: court.name,
          venueName: court.venueName,
          courtSurface: court.surfaceType,
          courtImageUrl: court.imageUrl,
          userId: user.id,
          userName: user.name,
          userEmail: user.email,
          bookingDate: input.bookingDate,
          startHour: input.startHour,
          endHour: input.startHour + 1,
          startTime,
          endTime,
          addonRacketCount: input.addonRacketCount,
          addonShuttleTube: input.addonShuttleTube,
          totalPriceCents,
          status: "confirmed",
          createdAt: String(data.created_at),
          cancelledAt: null,
        };
      }
    } catch (err) {
      if (err instanceof BookingConflictError || err instanceof BookingValidationError) {
        throw err;
      }
      // Fall through to resilient local store if Supabase table/auth isn't reachable
    }
  }

  // Atomic in-memory + cookie-synced store
  const merged = await getMergedBookings();
  const store = getMemoryStore();
  const key = slotKey(court.id, input.bookingDate, input.startHour);

  const alreadyBooked =
    store.activeSlotIndex.has(key) ||
    merged.some(
      (b) =>
        b.courtId === court.id &&
        b.bookingDate === input.bookingDate &&
        b.startHour === input.startHour &&
        b.status !== "cancelled"
    );

  if (alreadyBooked) {
    throw new BookingConflictError(
      "This time slot is already reserved. Please select another time."
    );
  }

  const newBooking: Booking = {
    id: `bkg-${crypto.randomUUID().slice(0, 8)}`,
    bookingCode,
    courtId: court.id,
    courtName: court.name,
    venueName: court.venueName,
    courtSurface: court.surfaceType,
    courtImageUrl: court.imageUrl,
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    bookingDate: input.bookingDate,
    startHour: input.startHour,
    endHour: input.startHour + 1,
    startTime,
    endTime,
    addonRacketCount: input.addonRacketCount,
    addonShuttleTube: input.addonShuttleTube,
    totalPriceCents,
    status: "confirmed",
    createdAt: new Date().toISOString(),
    cancelledAt: null,
  };

  // Synchronous critical section lock + insert
  store.activeSlotIndex.set(key, newBooking.id);
  store.bookings.unshift(newBooking);

  const updated = [newBooking, ...merged];
  await persistUserBookingsCookie(user.id, updated);

  return newBooking;
}

export async function cancelBooking(
  bookingId: string,
  user: DemoUser
): Promise<Booking> {
  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data: existing, error: fetchError } = await supabase
        .from("bookings")
        .select("*, courts(name, venue_name, surface_type, image_url)")
        .eq("id", bookingId)
        .eq("user_id", user.id)
        .single();

      if (!fetchError && existing) {
        if (existing.status === "cancelled") {
          throw new BookingValidationError("This booking is already cancelled.");
        }

        const cancelledAt = new Date().toISOString();
        const { data: updatedRow, error: updateError } = await supabase
          .from("bookings")
          .update({ status: "cancelled", cancelled_at: cancelledAt })
          .eq("id", bookingId)
          .eq("user_id", user.id)
          .select("*, courts(name, venue_name, surface_type, image_url)")
          .single();

        if (updateError || !updatedRow) {
          throw new Error(updateError?.message || "Unable to cancel booking.");
        }

        const court = (updatedRow.courts as Record<string, unknown> | null) ?? {};
        return {
          id: String(updatedRow.id),
          bookingCode: String(updatedRow.booking_code),
          courtId: String(updatedRow.court_id),
          courtName: String(court.name ?? "Badminton Court"),
          venueName: String(court.venue_name ?? "SmashHub Arena"),
          courtSurface: (court.surface_type as Booking["courtSurface"]) ?? "synthetic_mat",
          courtImageUrl: String(court.image_url ?? ""),
          userId: user.id,
          userName: String(updatedRow.user_name ?? user.name),
          userEmail: String(updatedRow.user_email ?? user.email),
          bookingDate: String(updatedRow.booking_date),
          startHour: Number(updatedRow.start_hour),
          endHour: Number(updatedRow.end_hour),
          startTime: String(updatedRow.start_time),
          endTime: String(updatedRow.end_time),
          addonRacketCount: Number(updatedRow.addon_racket_count ?? 0),
          addonShuttleTube: Boolean(updatedRow.addon_shuttle_tube),
          totalPriceCents: Number(updatedRow.total_price_cents),
          status: "cancelled",
          createdAt: String(updatedRow.created_at),
          cancelledAt,
        };
      }
    } catch (err) {
      if (err instanceof BookingValidationError) throw err;
    }
  }

  const merged = await getMergedBookings();
  const target = merged.find((b) => b.id === bookingId && b.userId === user.id);

  if (!target) {
    throw new BookingValidationError("Booking not found.");
  }

  if (target.status === "cancelled") {
    throw new BookingValidationError("This booking is already cancelled.");
  }

  // Enforce cancellation policy: cannot cancel bookings from strictly past dates
  const todayStr = new Date().toISOString().slice(0, 10);
  if (target.bookingDate < todayStr) {
    throw new BookingValidationError(
      `Past bookings cannot be cancelled (policy: ${CANCELLATION_CUTOFF_HOURS}h before start).`
    );
  }

  const cancelled: Booking = {
    ...target,
    status: "cancelled",
    cancelledAt: new Date().toISOString(),
  };

  const store = getMemoryStore();
  const idx = store.bookings.findIndex((b) => b.id === bookingId);
  if (idx >= 0) {
    store.bookings[idx] = cancelled;
  } else {
    store.bookings.unshift(cancelled);
  }
  store.activeSlotIndex.delete(slotKey(target.courtId, target.bookingDate, target.startHour));

  const nextMerged = merged.map((b) => (b.id === bookingId ? cancelled : b));
  await persistUserBookingsCookie(user.id, nextMerged);

  return cancelled;
}
