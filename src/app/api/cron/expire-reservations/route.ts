import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { expireReservations } from "@/server/bookings";

/** Housekeeping only. Capacity never depends on this job: expired holds are also ignored or expired on read. */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const sent = request.headers.get("authorization") ?? "";
  const hash = (value: string) => createHash("sha256").update(value).digest();
  const authorized = Boolean(secret) && timingSafeEqual(hash(sent), hash(`Bearer ${secret}`));
  if (!authorized) return NextResponse.json({ data: null, error: { code: "UNAUTHENTICATED", message: "UNAUTHENTICATED" } }, { status: 401 });
  try {
    return NextResponse.json({ data: { expired: await expireReservations() }, error: null });
  } catch {
    return NextResponse.json({ data: null, error: { code: "INTERNAL", message: "INTERNAL" } }, { status: 500 });
  }
}
