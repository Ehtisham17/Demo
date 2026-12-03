import { NextRequest, NextResponse } from "next/server";
import { getCourtAvailability } from "@/lib/services/courts";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date") || new Date().toISOString().slice(0, 10);
  const clientToday = searchParams.get("clientToday") ?? undefined;
  const clientHourRaw = searchParams.get("clientHour");
  const clientHour =
    clientHourRaw !== null ? Number.parseInt(clientHourRaw, 10) : undefined;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json(
      { error: "Invalid date format. Expected YYYY-MM-DD." },
      { status: 400 }
    );
  }

  const availability = await getCourtAvailability(
    id,
    date,
    clientToday,
    clientHour
  );
  if (!availability) {
    return NextResponse.json({ error: "Court not found" }, { status: 404 });
  }

  return NextResponse.json(availability);
}
