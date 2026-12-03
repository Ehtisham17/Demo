/**
 * SmashHub End-to-End QA Verification Script
 * Usage: node scripts/qa-verify.mjs http://localhost:3000
 */

const BASE_URL = process.argv[2] || "http://localhost:3000";

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`QA Assertion Failed: ${msg}`);
  }
}

async function run() {
  console.log(`Running SmashHub QA against ${BASE_URL}...`);

  // 1. Check HTML pages
  for (const path of ["/", "/courts/arena-pro-1", "/bookings", "/login"]) {
    const res = await fetch(`${BASE_URL}${path}`);
    assert(res.status === 200, `GET ${path} returned ${res.status}`);
    console.log(`  [PASS] GET ${path} -> 200`);
  }

  // 2. Fetch courts
  const courtsRes = await fetch(`${BASE_URL}/api/courts`);
  assert(courtsRes.status === 200, "GET /api/courts failed");
  const { courts } = await courtsRes.json();
  assert(Array.isArray(courts) && courts.length === 6, `Expected 6 courts, got ${courts?.length}`);
  console.log(`  [PASS] GET /api/courts -> ${courts.length} courts`);

  const targetCourt = courts[0];
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  // 3. Check availability before booking
  const avail1Res = await fetch(
    `${BASE_URL}/api/courts/${targetCourt.id}/availability?date=${tomorrow}`
  );
  assert(avail1Res.status === 200, "Availability fetch failed");
  const avail1 = await avail1Res.json();
  const slot10Before = avail1.slots.find((s) => s.startHour === 10);
  assert(slot10Before && slot10Before.status === "available", "10:00 slot should initially be available");
  console.log(`  [PASS] Availability check -> 10:00 open on ${tomorrow}`);

  // 4. Sign in User 1 (Alex)
  const login1Res = await fetch(`${BASE_URL}/api/auth/demo`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: "demo-user-alex" }),
  });
  assert(login1Res.status === 200, "Demo login 1 failed");
  const cookie1 = login1Res.headers.get("set-cookie")?.split(";")[0];
  assert(cookie1, "Expected auth cookie for User 1");

  // 5. Create Booking
  const bookRes = await fetch(`${BASE_URL}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookie1,
    },
    body: JSON.stringify({
      courtId: targetCourt.id,
      bookingDate: tomorrow,
      startHour: 10,
      addonRacketCount: 2,
      addonShuttleTube: true,
    }),
  });
  assert(bookRes.status === 201, `Expected 201 Created, got ${bookRes.status}`);
  const { booking } = await bookRes.json();
  assert(booking.bookingCode.startsWith("SMH-"), "Expected SMH- booking code");
  assert(booking.totalPriceCents === 4000, `Expected 4000 cents, got ${booking.totalPriceCents}`);
  console.log(`  [PASS] Created booking ${booking.bookingCode} ($40)`);

  // 6. Sign in User 2 (Maya) & attempt double-booking on same slot
  const login2Res = await fetch(`${BASE_URL}/api/auth/demo`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: "demo-user-maya" }),
  });
  const cookie2 = login2Res.headers.get("set-cookie")?.split(";")[0];

  const doubleRes = await fetch(`${BASE_URL}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookie2,
    },
    body: JSON.stringify({
      courtId: targetCourt.id,
      bookingDate: tomorrow,
      startHour: 10,
      addonRacketCount: 0,
      addonShuttleTube: false,
    }),
  });
  assert(doubleRes.status === 409, `Expected 409 Conflict on double booking, got ${doubleRes.status}`);
  console.log(`  [PASS] Double-booking prevented with HTTP 409 Conflict`);

  // 7. Verify slot now shows booked
  const avail2Res = await fetch(
    `${BASE_URL}/api/courts/${targetCourt.id}/availability?date=${tomorrow}`
  );
  const avail2 = await avail2Res.json();
  const slot10Booked = avail2.slots.find((s) => s.startHour === 10);
  assert(slot10Booked?.status === "booked", "10:00 slot should now be booked");
  console.log(`  [PASS] Slot status updated to 'booked'`);

  // 8. Cancel booking as User 1
  const cancelRes = await fetch(`${BASE_URL}/api/bookings/${booking.id}/cancel`, {
    method: "PATCH",
    headers: { Cookie: cookie1 },
  });
  assert(cancelRes.status === 200, `Cancel failed with ${cancelRes.status}`);
  const { booking: cancelled } = await cancelRes.json();
  assert(cancelled.status === "cancelled", "Expected status 'cancelled'");
  console.log(`  [PASS] Cancelled booking ${booking.bookingCode}`);

  // 9. Verify slot is available again
  const avail3Res = await fetch(
    `${BASE_URL}/api/courts/${targetCourt.id}/availability?date=${tomorrow}`
  );
  const avail3 = await avail3Res.json();
  const slot10Freed = avail3.slots.find((s) => s.startHour === 10);
  assert(slot10Freed?.status === "available", "10:00 slot should be available again after cancel");
  console.log(`  [PASS] Slot freed back to 'available' after cancellation`);

  console.log("ALL QA CHECKS PASSED.");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
