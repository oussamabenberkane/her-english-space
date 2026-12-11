import { signIn, signOut as authSignOut } from "next-auth/react";
import type { ApiResult, Profile } from "@/contracts/domain";
import { safeReturnTo } from "@/components/return-to";

/** Same-origin cookie requests: the Auth.js session cookie is HttpOnly, so the browser never handles a token. */
export async function startGoogleSignIn(returnTo = "/student") {
  await signIn("google", { redirectTo: safeReturnTo(returnTo) });
}

export async function signOut() {
  try { await authSignOut({ redirect: false }); } finally { window.dispatchEvent(new Event("hes-auth-change")); }
}

export class RequestError extends Error { constructor(message: string, public code: string) { super(message); } }
export async function api<T>(path: string, body?: Record<string, unknown>, method: "GET" | "POST" | "PATCH" = body ? "POST" : "GET"): Promise<T> {
  const response = await fetch(path, { method, credentials: "same-origin", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
  const result = await response.json().catch(() => null) as ApiResult<T> | null;
  if (!result || !response.ok || result.error) throw new RequestError(result?.error?.code === "UNAUTHENTICATED" ? "Sign in to continue." : result?.error?.message ?? "Request failed.", result?.error?.code ?? "INTERNAL");
  return result.data;
}
export async function currentProfile() { return api<Profile & { status?: string }>("/api/auth/profile"); }
