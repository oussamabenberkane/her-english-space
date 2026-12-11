import type { ApiResult, Profile } from "@/contracts/domain";

type Tokens = { access_token: string; refresh_token: string; expires_at: number };
const sessionKey = "hes-auth-session";
const verifierKey = "hes-pkce-verifier";
const returnKey = "hes-auth-return";

function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Google sign-in is not configured yet.");
  return { url: url.replace(/\/$/, ""), key };
}

function encoded(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

function getTokens(): Tokens | null {
  try { return JSON.parse(sessionStorage.getItem(sessionKey) ?? "null") as Tokens | null; } catch { return null; }
}

function saveTokens(value: { access_token: string; refresh_token: string; expires_in: number }) {
  sessionStorage.setItem(sessionKey, JSON.stringify({ access_token: value.access_token, refresh_token: value.refresh_token, expires_at: Date.now() + value.expires_in * 1000 } satisfies Tokens));
  window.dispatchEvent(new Event("hes-auth-change"));
}

export async function startGoogleSignIn(returnTo = "/student") {
  const { url } = config();
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const verifier = encoded(bytes);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  sessionStorage.setItem(verifierKey, verifier);
  sessionStorage.setItem(returnKey, returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/student");
  const callback = `${window.location.origin}/auth/callback`;
  const authorize = new URL(`${url}/auth/v1/authorize`);
  authorize.searchParams.set("provider", "google");
  authorize.searchParams.set("redirect_to", callback);
  authorize.searchParams.set("code_challenge", encoded(digest));
  authorize.searchParams.set("code_challenge_method", "s256");
  window.location.assign(authorize.toString());
}

export async function completeGoogleSignIn(code: string): Promise<string> {
  const { url, key } = config();
  const verifier = sessionStorage.getItem(verifierKey);
  if (!verifier) throw new Error("Sign-in session expired. Start again.");
  const response = await fetch(`${url}/auth/v1/token?grant_type=pkce`, { method: "POST", headers: { apikey: key, "Content-Type": "application/json" }, body: JSON.stringify({ auth_code: code, code_verifier: verifier }) });
  const result = await response.json();
  if (!response.ok || !result.access_token) throw new Error("Google sign-in could not be completed.");
  saveTokens(result);
  sessionStorage.removeItem(verifierKey);
  const returnTo = sessionStorage.getItem(returnKey) ?? "/student";
  sessionStorage.removeItem(returnKey);
  return returnTo;
}

export async function accessToken(): Promise<string | null> {
  const tokens = getTokens();
  if (!tokens) return null;
  if (tokens.expires_at > Date.now() + 30_000) return tokens.access_token;
  const { url, key } = config();
  const response = await fetch(`${url}/auth/v1/token?grant_type=refresh_token`, { method: "POST", headers: { apikey: key, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: tokens.refresh_token }) });
  const result = await response.json();
  if (!response.ok || !result.access_token) { signOut(); return null; }
  saveTokens(result);
  return result.access_token;
}

export async function signOut() {
  const tokens = getTokens();
  sessionStorage.removeItem(sessionKey);
  window.dispatchEvent(new Event("hes-auth-change"));
  if (tokens) {
    try { const { url, key } = config(); await fetch(`${url}/auth/v1/logout`, { method: "POST", headers: { apikey: key, Authorization: `Bearer ${tokens.access_token}` } }); } catch { /* Local session is already cleared. */ }
  }
}

export class RequestError extends Error { constructor(message: string, public code: string) { super(message); } }
export async function api<T>(path: string, body?: Record<string, unknown>, method: "GET" | "POST" | "PATCH" = body ? "POST" : "GET"): Promise<T> {
  const token = await accessToken();
  if (!token) throw new RequestError("Sign in to continue.", "UNAUTHENTICATED");
  const response = await fetch(path, { method, headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
  const result = await response.json() as ApiResult<T>;
  if (!response.ok || result.error) throw new RequestError(result.error?.message ?? "Request failed.", result.error?.code ?? "INTERNAL");
  return result.data;
}
export async function currentProfile() { return api<Profile & { status?: string }>("/api/auth/profile"); }
