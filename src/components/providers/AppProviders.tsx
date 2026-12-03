"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import type { DemoUser } from "@/types/booking";

type ToastType = "success" | "error" | "info";

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  type: ToastType;
}

interface AppContextValue {
  user: DemoUser | null;
  authLoading: boolean;
  refreshUser: () => Promise<void>;
  signInDemo: (userId?: string, custom?: { name: string; email: string }) => Promise<DemoUser | null>;
  signOut: () => Promise<void>;
  toast: (opts: { title: string; description?: string; type?: ToastType }) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({
  children,
  initialUser,
}: {
  children: React.ReactNode;
  initialUser: DemoUser | null;
}) {
  const [user, setUser] = useState<DemoUser | null>(initialUser);
  const [authLoading, setAuthLoading] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    ({
      title,
      description,
      type = "info",
    }: {
      title: string;
      description?: string;
      type?: ToastType;
    }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, description, type }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { user: DemoUser | null };
        setUser(data.user);
      }
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    setUser(initialUser);
  }, [initialUser]);

  const signInDemo = useCallback(
    async (userId?: string, custom?: { name: string; email: string }) => {
      setAuthLoading(true);
      try {
        const res = await fetch("/api/auth/demo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(custom ? custom : { userId }),
        });
        if (!res.ok) throw new Error("Failed to sign in");
        const data = (await res.json()) as { user: DemoUser };
        setUser(data.user);
        toast({
          title: `Signed in as ${data.user.name}`,
          description: "Ready to reserve courts and manage bookings.",
          type: "success",
        });
        return data.user;
      } catch {
        toast({
          title: "Sign in failed",
          description: "Please try again.",
          type: "error",
        });
        return null;
      } finally {
        setAuthLoading(false);
      }
    },
    [toast]
  );

  const signOut = useCallback(async () => {
    setAuthLoading(true);
    try {
      await fetch("/api/auth/demo", { method: "DELETE" });
      setUser(null);
      toast({ title: "Signed out", type: "info" });
    } finally {
      setAuthLoading(false);
    }
  }, [toast]);

  return (
    <AppContext.Provider
      value={{ user, authLoading, refreshUser, signInDemo, signOut, toast }}
    >
      {children}
      {/* Toast viewport */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-lg ring-1 ring-slate-900/5 transition-all"
          >
            {item.type === "success" && (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            )}
            {item.type === "error" && (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            )}
            {item.type === "info" && (
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">{item.title}</p>
              {item.description && (
                <p className="mt-0.5 text-xs text-slate-600">{item.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Close notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProviders");
  }
  return ctx;
}
