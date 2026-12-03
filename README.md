# SmashHub — Badminton Court Booking Platform

A modern, commercial-grade Badminton Court Booking platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Supabase (PostgreSQL + `btree_gist`)**.

## Core Features

- **Court Discovery & Filtering:** Search courts by arena/amenities and filter by surface (`BWF Pro Synthetic Mat`, `Maple Hardwood`, `Cushioned Acrylic`), indoor status, and climate control (AC).
- **Interactive Hourly Slot Matrix:** 7-day date selector with live availability states (`Available`, `Peak`, `Booked`, `Passed`) and dynamic peak-hour pricing (`18:00–21:00`).
- **Atomic Double-Booking Prevention:**
  - **PostgreSQL / Supabase mode:** Uses `btree_gist` exclusion constraint (`no_overlapping_court_bookings`) on `(court_id, slot_range)` with `WHERE (status <> 'cancelled')`, returning `23P01` mapped to HTTP `409 Conflict`.
  - **Resilient Local / Serverless Store mode:** Synchronous slot-lock map + cookie synchronization ensures zero double bookings even before Supabase keys are added.
- **Equipment Add-ons & Doubles Cost Split:** Rent rackets (`$4` each), add a feather shuttle tube (`$8`), and preview the 4-player doubles split cost.
- **Instant Confirmation & Check-In Pass:** Generates a unique `SMH-XXXX` booking code and deterministic QR check-in pass.
- **My Bookings & Cancellation:** View confirmed/cancelled bookings, open check-in passes, and cancel bookings to immediately release slots for other players.

## Team Allocation & Branching Strategy

- **Repository:** `https://github.com/Ehtisham17/Demo`
- **Branches:**
  - `main` — Production / demo-ready build
  - `develop` — Integration branch
  - `feature/frontend` — **Member 1** (Layout, Design System, Discovery UI)
  - `feature/backend` — **Member 2** (Supabase Schema, Services, API Routes, Auth)
  - `feature/booking` — **Member 3** (Court Detail, Slot Grid, Checkout, My Bookings)
  - `feature/testing` — **Member 4** (Contracts, QA, Integration, Vercel Deployment)

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Optional — Connect Supabase:
   - Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
   - Execute `supabase/schema.sql` in your Supabase SQL Editor.
   *(If omitted, the app runs out of the box using the resilient local/cookie-synced booking engine.)*
3. Start development server:
   ```bash
   npm run dev
   ```
4. Production build check:
   ```bash
   npm run typecheck && npm run build
   ```
