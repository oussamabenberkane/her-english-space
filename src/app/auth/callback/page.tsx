"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { completeGoogleSignIn } from "@/components/auth-client";
import { Notice, PublicShell } from "@/components/site";
export default function AuthCallback() {
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { const params = new URLSearchParams(window.location.search); const code = params.get("code"); if (!code) { setError("Google did not return a sign-in code."); return; } completeGoogleSignIn(code).then((path) => { window.location.replace(path); }).catch((cause) => setError(cause instanceof Error ? cause.message : "Sign-in could not be completed.")); }, []);
  return <PublicShell><div className="section-wrap narrow"><h1>Signing you in</h1>{error ? <><Notice title="Sign-in failed" tone="alert">{error}</Notice><Link className="button" href="/sign-in">Try again</Link></> : <p role="status">Completing Google sign-in…</p>}</div></PublicShell>;
}
