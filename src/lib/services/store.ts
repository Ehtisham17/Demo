import { cookies } from "next/headers";
import { buildSeedBookings, MOCK_COURTS } from "@/lib/mock-data";
import type { Booking, Court } from "@/types/booking";

export const BOOKINGS_COOKIE = "smashhub_bookings_v1";

interface MemoryStore {
  courts: Court[];
  bookings: Booking[];
  // Atomic slot lock index: `${courtId}::${bookingDate}::${startHour}` -> bookingId
  activeSlotIndex: Map<string, string>;
}

const globalForStore = globalThis as unknown as {
  __smashhubStore?: MemoryStore;
};

function createInitialStore(): MemoryStore {
  const bookings = buildSeedBookings();
  const activeSlotIndex = new Map<string, string>();
  for (const b of bookings) {
    if (b.status === "confirmed") {
      activeSlotIndex.set(slotKey(b.courtId, b.bookingDate, b.startHour), b.id);
    }
  }
  return {
    courts: MOCK_COURTS,
    bookings,
    activeSlotIndex,
  };
}

export function slotKey(courtId: string, bookingDate: string, startHour: number): string {
  return `${courtId}::${bookingDate}::${startHour}`;
}

export function getMemoryStore(): MemoryStore {
  if (!globalForStore.__smashhubStore) {
    globalForStore.__smashhubStore = createInitialStore();
  }
  return globalForStore.__smashhubStore;
}

/**
 * Merges serverless cookie-persisted bookings with in-memory store so bookings
 * stay consistent across Vercel serverless cold starts as well as concurrent hits.
 */
export async function readCookieBookings(): Promise<Booking[]> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(BOOKINGS_COOKIE)?.value;
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Booking[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function getMergedBookings(): Promise<Booking[]> {
  const store = getMemoryStore();
  const cookieBookings = await readCookieBookings();

  const byId = new Map<string, Booking>();
  for (const b of store.bookings) {
    byId.set(b.id, b);
  }
  for (const cb of cookieBookings) {
    const existing = byId.get(cb.id);
    // Prefer cancelled status if either source cancelled it
    if (!existing || (cb.status === "cancelled" && existing.status !== "cancelled")) {
      byId.set(cb.id, cb);
      const key = slotKey(cb.courtId, cb.bookingDate, cb.startHour);
      if (cb.status === "confirmed") {
        store.activeSlotIndex.set(key, cb.id);
      } else if (store.activeSlotIndex.get(key) === cb.id) {
        store.activeSlotIndex.delete(key);
      }
    }
  }

  return Array.from(byId.values());
}

export async function persistUserBookingsCookie(
  userId: string,
  allBookings: Booking[]
): Promise<void> {
  try {
    const cookieStore = await cookies();
    const userBookings = allBookings.filter((b) => b.userId === userId).slice(0, 25);
    cookieStore.set(BOOKINGS_COOKIE, JSON.stringify(userBookings), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  } catch {
    // Ignore when called outside mutable cookie context
  }
}
