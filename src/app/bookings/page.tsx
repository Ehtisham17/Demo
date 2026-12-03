import React from "react";
import { getCurrentUser } from "@/lib/auth";
import { listUserBookings } from "@/lib/services/bookings";
import { MyBookingsClient } from "@/components/booking/MyBookingsClient";

export const dynamic = "force-dynamic";

export default async function BookingsPage() {
  const user = await getCurrentUser();
  const initialBookings = user ? await listUserBookings(user) : [];

  return <MyBookingsClient initialBookings={initialBookings} />;
}
