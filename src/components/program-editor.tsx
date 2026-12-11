"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, currentProfile } from "@/components/auth-client";
import { Notice } from "@/components/site";
type Program = { id: string; title: string; description: string; status: string; source_url: string | null; verification_notes: string | null };
export function ProgramEditor({ id }: { id: string }) {
  const [program, setProgram] = useState<Program | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { Promise.all([currentProfile(), api<Program[]>("/api/teacher/offerings")]).then(([profile, items]) => { if (profile.role !== "teacher") throw new Error("Teacher access is required."); setProgram(items.find((item) => item.id === id) ?? null); }).catch((cause) => setError(cause instanceof Error ? cause.message : "Program could not be loaded.")); }, [id]);
  return <main className="section-wrap narrow"><Link href="/teacher/programs">Back to programs</Link><h1>Edit program</h1>{error && <Notice title="Program unavailable" tone="alert">{error}</Notice>}{program === undefined && !error && <p role="status">Loading program…</p>}{program === null && <Notice title="Program not found">This program is not in your account.</Notice>}{program && (!["draft", "changes_requested"].includes(program.status) ? <Notice title="Editing unavailable">This program is {program.status.replaceAll("_", " ")}.</Notice> : <form className="editor-form" onSubmit={async (event) => { event.preventDefault(); setBusy(true); setError(null); setSuccess(false); const data = new FormData(event.currentTarget); try { await api(`/api/offerings/${id}`, { title: data.get("title"), description: data.get("description"), sourceUrl: data.get("sourceUrl"), verificationNotes: data.get("verificationNotes") }, "PATCH"); setSuccess(true); } catch (cause) { setError(cause instanceof Error ? cause.message : "Changes could not be saved."); } finally { setBusy(false); } }}><label>Title<input name="title" defaultValue={program.title} maxLength={180} required /></label><label>Description<textarea name="description" defaultValue={program.description} rows={6} required /></label><label>Source URL<input name="sourceUrl" defaultValue={program.source_url ?? ""} type="url" /></label><label>Verification notes<textarea name="verificationNotes" defaultValue={program.verification_notes ?? ""} rows={4} required /></label><button className="button" disabled={busy}>Save changes</button></form>)}{success && <Notice title="Changes saved">The program remains private until approved.</Notice>}</main>;
}

