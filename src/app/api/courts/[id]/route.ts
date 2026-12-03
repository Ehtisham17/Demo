import { NextResponse } from "next/server";
import { getCourtByIdOrSlug } from "@/lib/services/courts";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const court = await getCourtByIdOrSlug(id);
  if (!court) {
    return NextResponse.json({ error: "Court not found" }, { status: 404 });
  }
  return NextResponse.json({ court });
}
