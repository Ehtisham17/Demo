import React from "react";
import { listCourts } from "@/lib/services/courts";
import { CourtDiscovery } from "@/components/courts/CourtDiscovery";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const courts = await listCourts();
  return <CourtDiscovery initialCourts={courts} />;
}
