"use client";

import { useEffect } from "react";

/** Fades `.reveal` elements in as they scroll into view. Does nothing under reduced motion. */
export function Reveal() {
  useEffect(() => {
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    const items = document.querySelectorAll(".reveal");
    root.classList.add("js");
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add("visible"); observer.unobserve(entry.target); }
    }), { threshold: 0.08 });
    items.forEach((item) => observer.observe(item));
    return () => { observer.disconnect(); root.classList.remove("js"); };
  }, []);
  return null;
}
