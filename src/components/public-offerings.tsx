"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { ApiResult, OfferingSummary, Session } from "@/contracts/domain";
import { NoOfferings } from "@/components/programs";
import { Notice } from "@/components/site";
import { OfferingCard, SessionChoice } from "@/components/workflows";

async function readApi<T>(path: string): Promise<T> {
  const response = await fetch(path, { cache: "no-store" });
  const result: ApiResult<T> = await response.json();
  if (!response.ok || result.error) throw new Error(result.error?.message ?? "Unable to load data");
  return result.data;
}

export function PublishedOfferings() {
  const [offerings, setOfferings] = useState<OfferingSummary[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => { let active = true; readApi<OfferingSummary[]>("/api/offerings").then((items) => { if (active) setOfferings(items); }).catch(() => { if (active) setError(true); }); return () => { active = false; }; }, []);
  if (error) return <Notice title="Programs could not be loaded" tone="alert">Try again later.</Notice>;
  if (!offerings) return <p role="status">Loading published programs…</p>;
  if (offerings.length === 0) return <NoOfferings />;
  return <section aria-label="Published programs" className="offerings-grid">{offerings.map((offering) => <OfferingCard key={offering.id} offering={offering} />)}</section>;
}

export function PublishedOfferingDetail({ id }: { id: string }) {
  const [offering, setOffering] = useState<OfferingSummary | null | undefined>(undefined);
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => { let active = true; Promise.all([readApi<OfferingSummary[]>("/api/offerings"), readApi<Session[]>(`/api/offerings/${encodeURIComponent(id)}/sessions`)]).then(([items, slots]) => { if (!active) return; setOffering(items.find((item) => item.id === id) ?? null); setSessions(slots); }).catch(() => { if (active) setError(true); }); return () => { active = false; }; }, [id]);
  if (error) return <Notice title="Program details could not be loaded" tone="alert">Try again later.</Notice>;
  if (offering === undefined || sessions === null) return <p role="status">Loading program details…</p>;
  if (!offering) return <Notice title="Program unavailable">This program is not published or could not be found.</Notice>;
  return <><span className="record-type">{offering.type}</span><h1>{offering.title}</h1><p className="detail-lead">{offering.description}</p><p>Teacher: <Link href={`/teachers/${offering.teacher.id}`}>{offering.teacher.displayName}</Link></p><section className="sessions"><h2>Available times</h2>{sessions.length ? <fieldset><legend>Choose a session</legend>{sessions.map((session) => <SessionChoice key={session.id} session={session} selected={selected === session.id} onSelect={setSelected} />)}</fieldset> : <p>No sessions are available for this program yet.</p>}{selected && <Notice title="Booking sign-in pending">Google sign-in must be connected before you can reserve this time.</Notice>}</section></>;
}
