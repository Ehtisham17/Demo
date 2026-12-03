import React from "react";
import { notFound } from "next/navigation";
import { getCourtAvailability } from "@/lib/services/courts";
import { CourtBookingExperience } from "@/components/booking/CourtBookingExperience";

export const dynamic = "force-dynamic";

export default async function CourtDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const today = new Date().toISOString().slice(0, 10);
  const availability = await getCourtAvailability(id, today);

  if (!availability) {
    notFound();
  }

  return (
    <CourtBookingExperience
      court={availability.court}
      initialAvailability={availability}
    />
  );
}
