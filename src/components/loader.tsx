"use client";

import { useEffect, useState } from "react";
import { INTRO_KEY, Monogram, Wordmark } from "@/components/logo";

const SHOW_MS = 2400;
const LEAVE_MS = 600;

/** Three-second animated brand intro, shown once per browser session. */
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
        <div className="loader-orbit"><Monogram className="loader-mark" /></div>
        <Wordmark />
        <span className="loader-progress" aria-hidden="true" />
      </div>
    </div>
  );
}
