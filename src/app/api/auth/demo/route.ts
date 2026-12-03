import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { DEMO_USER_COOKIE } from "@/lib/auth";
import { DEMO_USERS } from "@/lib/mock-data";
import type { DemoUser } from "@/types/booking";

export async function POST(request: NextRequest) {
  let body: { userId?: string; name?: string; email?: string } = {};
  try {
    body = (await request.json()) as {
      userId?: string;
      name?: string;
      email?: string;
    };
  } catch {
    body = {};
  }

  let user: DemoUser = DEMO_USERS[0];
  if (body.userId) {
    const matched = DEMO_USERS.find((u) => u.id === body.userId);
    if (matched) user = matched;
  } else if (body.name && body.email) {
    user = {
      id: `demo-${Buffer.from(body.email.toLowerCase()).toString("hex").slice(0, 12)}`,
      name: body.name.trim(),
      email: body.email.trim().toLowerCase(),
      skillLevel: "Intermediate",
    };
  }

  const cookieStore = await cookies();
  cookieStore.set(DEMO_USER_COOKIE, JSON.stringify(user), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return NextResponse.json({ user });
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_USER_COOKIE);
  return NextResponse.json({ ok: true });
}
