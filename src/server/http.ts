import { NextRequest, NextResponse } from "next/server";
import type { ApiError, ApiResult } from "@/contracts/domain";
import { AppError } from "@/server/db";

type RecordValue = Record<string, unknown>;
const STATUS: Record<ApiError["code"], number> = { UNAUTHENTICATED: 401, FORBIDDEN: 403, VALIDATION: 400, NOT_FOUND: 404, CAPACITY_FULL: 409, CONFLICT: 409, INTERNAL: 500 };

function fail(code: ApiError["code"]): NextResponse<ApiResult<never>> {
  return NextResponse.json({ data: null, error: { code, message: code.replaceAll("_", " ") } }, { status: STATUS[code] });
}

export function errorResponse(error: unknown): NextResponse<ApiResult<never>> {
  if (error instanceof AppError) return fail(error.code);
  // Postgres constraint failures map to the same vocabulary the SQL functions used.
  const pg = typeof error === "object" && error !== null && "code" in error ? String((error as { code: unknown }).code) : "";
  if (pg === "23505") return fail("CONFLICT");
  if (pg === "23514" || pg === "22P02" || pg === "22007" || pg === "22003" || pg === "22001") return fail("VALIDATION");
  console.error("API error", error instanceof Error ? error.message : "unknown");
  return fail("INTERNAL");
}

export function ok(data: unknown): NextResponse<ApiResult<unknown>> {
  return NextResponse.json({ data, error: null });
}

/** Browsers always send Origin on cross-origin and same-origin POST/PATCH; reject anything that is not our own site. */
export function assertSameOrigin(request: NextRequest): void {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return;
  const origin = request.headers.get("origin");
  if (!origin) throw new AppError("FORBIDDEN");
  const allowed = new Set([request.nextUrl.origin]);
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (site) { try { allowed.add(new URL(site).origin); } catch { /* ignore malformed config */ } }
  if (!allowed.has(origin)) throw new AppError("FORBIDDEN");
}

export async function handle(request: NextRequest, work: () => Promise<unknown>): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    return ok(await work());
  } catch (error) { return errorResponse(error); }
}

export async function readBody(request: NextRequest): Promise<RecordValue> {
  const value: unknown = await request.json().catch(() => null);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new AppError("VALIDATION");
  return value as RecordValue;
}

export function stringField(value: unknown, max: number): string {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) throw new AppError("VALIDATION");
  return value.trim();
}

/** Optional free text: non-strings become null/empty rather than failing, like the SQL layer's defaults. */
export function optionalText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  if (value.length > max) throw new AppError("VALIDATION");
  return value;
}

export function uuidField(value: unknown): string {
  const text = stringField(value, 36);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(text)) throw new AppError("VALIDATION");
  return text;
}

/** Http(s) links only; blank becomes null. Source links are rendered as hrefs, so other schemes are refused. */
export function optionalUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const text = value.trim();
  if (text.length > 2000) throw new AppError("VALIDATION");
  let url: URL;
  try { url = new URL(text); } catch { throw new AppError("VALIDATION"); }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new AppError("VALIDATION");
  return text;
}

export function isoField(value: unknown): string {
  const text = stringField(value, 50);
  if (!Number.isFinite(Date.parse(text))) throw new AppError("VALIDATION");
  return new Date(text).toISOString();
}

export function timezoneField(value: unknown): string {
  const text = stringField(value, 100);
  try { new Intl.DateTimeFormat("en", { timeZone: text }); } catch { throw new AppError("VALIDATION"); }
  return text;
}
