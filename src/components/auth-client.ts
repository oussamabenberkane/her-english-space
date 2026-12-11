import type { ApiResult, Profile } from "@/contracts/domain";

/** Same-origin cookie requests: the session cookie is HttpOnly, so the browser never handles a token. */
export async function startGoogleSignIn(returnTo = "/student") {
  void returnTo;
  throw new Error("Google sign-in is not connected yet.");
}

export async function signOut() {
  window.dispatchEvent(new Event("hes-auth-change"));
}

export class RequestError extends Error { constructor(message: string, public code: string) { super(message); } }
export async function api<T>(path: string, body?: Record<string, unknown>, method: "GET" | "POST" | "PATCH" = body ? "POST" : "GET"): Promise<T> {
  const response = await fetch(path, { method, credentials: "same-origin", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
  const result = await response.json().catch(() => null) as ApiResult<T> | null;
  if (!result || !response.ok || result.error) throw new RequestError(result?.error?.code === "UNAUTHENTICATED" ? "Sign in to continue." : result?.error?.message ?? "Request failed.", result?.error?.code ?? "INTERNAL");
  return result.data;
}
export async function currentProfile() { return api<Profile & { status?: string }>("/api/auth/profile"); }
