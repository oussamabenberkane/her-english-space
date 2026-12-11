"use client";
import { useState } from "react";
import { startGoogleSignIn } from "@/components/auth-client";
import { Notice } from "@/components/site";
export function GoogleSignIn({ returnTo }: { returnTo?: string }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return <><button className="button" type="button" disabled={busy} onClick={async () => { setBusy(true); setError(null); try { await startGoogleSignIn(returnTo); } catch (cause) { setError(cause instanceof Error ? cause.message : "Sign-in could not start."); setBusy(false); } }}>Continue with Google</button>{error && <Notice title="Sign-in unavailable" tone="alert">{error}</Notice>}</>;
}
