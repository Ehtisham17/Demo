"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { DEMO_USERS } from "@/lib/mock-data";
import { useApp } from "@/components/providers/AppProviders";

export default function LoginPage() {
  const router = useRouter();
  const { user, signInDemo, authLoading } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const handleQuickDemo = async (userId: string) => {
    const signed = await signInDemo(userId);
    if (signed) {
      router.push("/");
      router.refresh();
    }
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    const signed = await signInDemo(undefined, { name, email });
    if (signed) {
      router.push("/");
      router.refresh();
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 bg-slate-950 px-6 py-8 text-white sm:px-8">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            Instant Player Access
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold sm:text-3xl">
            Sign in to SmashHub
          </h1>
          <p className="mt-1.5 text-sm text-slate-300">
            Choose a seeded demo player for 1-click access, or sign in with your own
            name & email to manage reservations.
          </p>
        </div>

        <div className="grid gap-8 p-6 sm:grid-cols-2 sm:p-8">
          {/* 1-Click Demo Profiles */}
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500">
              <UserCheck className="h-4 w-4 text-emerald-600" />
              1-Click Demo Players
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Switch accounts anytime to test concurrent double-booking prevention.
            </p>

            <div className="mt-4 flex flex-col gap-3">
              {DEMO_USERS.map((demo) => {
                const isCurrent = user?.id === demo.id;
                return (
                  <button
                    key={demo.id}
                    type="button"
                    disabled={authLoading}
                    onClick={() => handleQuickDemo(demo.id)}
                    className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-left transition hover:border-emerald-400 hover:bg-emerald-50/50 disabled:opacity-50"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-bold text-slate-900">
                          {demo.name}
                        </span>
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                          {demo.skillLevel}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">{demo.email}</p>
                    </div>
                    {isCurrent ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <ArrowRight className="h-4 w-4 text-slate-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Player Form */}
          <form onSubmit={handleCustomSubmit} className="flex flex-col justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Player Sign In
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Enter your player details to track your own court bookings.
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <label
                    htmlFor="player-name"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Full Name
                  </label>
                  <input
                    id="player-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Jordan Lee"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="player-email"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Email Address
                  </label>
                  <input
                    id="player-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jordan@example.com"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-50"
            >
              Continue as Player
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
