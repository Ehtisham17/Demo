import { cookies } from "next/headers";
import { DEMO_USERS } from "@/lib/mock-data";
import {
  createServerSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type { DemoUser } from "@/types/booking";

export const DEMO_USER_COOKIE = "smashhub_demo_user";

export async function getCurrentUser(): Promise<DemoUser | null> {
  // 1. Check Supabase Auth first when configured
  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        return {
          id: user.id,
          name:
            (user.user_metadata?.full_name as string) ||
            user.email?.split("@")[0] ||
            "Player",
          email: user.email ?? "",
          skillLevel: "Intermediate",
        };
      }
    } catch {
      // Fall back to demo session cookie if Supabase auth is unavailable
    }
  }

  // 2. Check demo session cookie
  const cookieStore = await cookies();
  const raw = cookieStore.get(DEMO_USER_COOKIE)?.value;
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as DemoUser;
    if (parsed?.id && parsed?.email) {
      return parsed;
    }
  } catch {
    const matched = DEMO_USERS.find((u) => u.id === raw);
    if (matched) return matched;
  }

  return null;
}
