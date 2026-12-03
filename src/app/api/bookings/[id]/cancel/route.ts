import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  BookingValidationError,
  cancelBooking,
} from "@/lib/services/bookings";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to cancel a booking." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  try {
    const booking = await cancelBooking(id, user);
    return NextResponse.json({ booking });
  } catch (err) {
    if (err instanceof BookingValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Unable to cancel booking." },
      { status: 500 }
    );
  }
}
