import { NextRequest, NextResponse } from "next/server";
import type { ApiError, ApiResult } from "@/contracts/domain";

type RecordValue = Record<string, unknown>;
const origin = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function fail(code: ApiError["code"], status: number): NextResponse<ApiResult<never>> {
  return NextResponse.json({ data: null, error: { code, message: code.replaceAll("_", " ") } }, { status });
}

export function authToken(request: NextRequest): string | null {
  const value = request.headers.get("authorization");
  return value?.startsWith("Bearer ") ? value.slice(7) : null;
}

export function errorResponse(error: unknown): NextResponse<ApiResult<never>> {
  const message = error instanceof Error ? error.message : "INTERNAL";
  const code = (["UNAUTHENTICATED", "FORBIDDEN", "VALIDATION", "NOT_FOUND", "CAPACITY_FULL", "CONFLICT"] as const).find((item) => message.includes(item)) ?? "INTERNAL";
  return fail(code, { UNAUTHENTICATED: 401, FORBIDDEN: 403, VALIDATION: 400, NOT_FOUND: 404, CAPACITY_FULL: 409, CONFLICT: 409, INTERNAL: 500 }[code]);
}

export function requireToken(request: NextRequest): string {
  const token = authToken(request);
  if (!token) throw new Error("UNAUTHENTICATED");
  return token;
}

export async function db(path: string, token: string | null, init: { method?: string; body?: RecordValue } = {}): Promise<unknown> {
  if (!origin || !anonKey) throw new Error("INTERNAL: Supabase environment is missing");
  const response = await fetch(`${origin}/rest/v1/${path}`, {
    method: init.method ?? "GET",
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${token ?? anonKey}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const result: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = typeof result === "object" && result !== null && "message" in result ? String(result.message) : "INTERNAL";
    if (response.status === 401) throw new Error("UNAUTHENTICATED");
    if (response.status === 403) throw new Error("FORBIDDEN");
    throw new Error(detail);
  }
  return result;
}

export async function rpc(name: string, token: string | null, body: RecordValue): Promise<unknown> {
  return db(`rpc/${name}`, token, { method: "POST", body });
}

export async function readBody(request: NextRequest): Promise<RecordValue> {
  const value: unknown = await request.json().catch(() => null);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("VALIDATION");
  return value as RecordValue;
}

export function stringField(value: unknown, max: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new Error("VALIDATION");
  return value.trim();
}

export function uuidField(value: unknown): string {
  const text = stringField(value, 36);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(text)) throw new Error("VALIDATION");
  return text;
}

export function ok(data: unknown): NextResponse<ApiResult<unknown>> {
  return NextResponse.json({ data, error: null });
}
