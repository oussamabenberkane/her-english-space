"use client";

import { useEffect, useState } from "react";
import { INTRO_KEY, Monogram, Wordmark } from "@/components/logo";

const SHOW_MS = 2000;
const LEAVE_MS = 600;

/** Intentional 2s brand intro, shown once per browser session on first load. */
export function Loader() {
  const [phase, setPhase] = useState<"show" | "leave" | "gone">("show");

  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem(INTRO_KEY) === "1"; } catch {}
    if (seen) { setPhase("gone"); return; }
    const leave = setTimeout(() => setPhase("leave"), SHOW_MS);
    const done = setTimeout(() => {
      try { sessionStorage.setItem(INTRO_KEY, "1"); } catch {}
      document.documentElement.classList.add("intro-seen");
      setPhase("gone");
    }, SHOW_MS + LEAVE_MS);
    return () => { clearTimeout(leave); clearTimeout(done); };
  }, []);

  if (phase === "gone") return null;
  return (
    <div className={`loader${phase === "leave" ? " loader-leave" : ""}`} role="status" aria-label="Loading Her English Space">
      <div className="loader-stage">
        <Monogram className="loader-mark" />
        <Wordmark className="loader-word" />
        <span className="loader-bar" aria-hidden="true" />
      </div>
    </div>
  );
}
