"use client";
import { useState } from "react";
import Link from "next/link";
import { api, RequestError } from "@/components/auth-client";
import { Notice } from "@/components/site";
export function InvitationAccept() {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);
  return <><form className="invite-form" onSubmit={async (event) => { event.preventDefault(); setBusy(true); setError(null); const token = String(new FormData(event.currentTarget).get("token") ?? "").trim(); try { await api("/api/invitations/accept", { token }); setSuccess(true); } catch (cause) { if (cause instanceof RequestError && cause.code === "UNAUTHENTICATED") { window.location.assign("/sign-in?returnTo=%2Finvite"); return; } setError(cause instanceof Error ? cause.message : "Invitation could not be accepted."); } finally { setBusy(false); } }}><label>Invitation token<input name="token" autoComplete="off" required /></label><button className="button" disabled={busy}>Accept invitation</button></form>{error && <Notice title="Invitation unavailable" tone="alert">{error}</Notice>}{success && <Notice title="Invitation accepted">Your access is ready. <Link href="/teacher">Open your teaching space</Link> or <Link href="/admin">open the admin space</Link>.</Notice>}</>;
}
