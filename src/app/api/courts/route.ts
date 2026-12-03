import { NextRequest, NextResponse } from "next/server";
import { listCourts } from "@/lib/services/courts";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? undefined;
  const surface = searchParams.get("surface") ?? undefined;
  const indoorOnly = searchParams.get("indoor") === "true";
  const acOnly = searchParams.get("ac") === "true";

  const courts = await listCourts({ q, surface, indoorOnly, acOnly });
  return NextResponse.json({ courts });
}
