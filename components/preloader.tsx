"use client";

import { useEffect, useState } from "react";

export function Preloader() {
  const [phase, setPhase] = useState<"active" | "leaving" | "done">("active");

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      const frame = requestAnimationFrame(() => setPhase("done"));
      return () => cancelAnimationFrame(frame);
    }

    const leaveTimer = window.setTimeout(() => setPhase("leaving"), 820);
    const doneTimer = window.setTimeout(() => setPhase("done"), 1320);

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      className="pp-preloader"
      data-phase={phase}
      aria-hidden="true"
    >
      <div className="pp-preloader-inner">
        <svg viewBox="0 0 48 37" fill="none" className="pp-preloader-mark">
          <path
            d="M3 5H16.5C27 5 27 19 16.5 19H5V32M25.5 5H34C45 5 45 19 34 19H25V32"
            stroke="currentColor"
            strokeWidth="4.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </svg>
        <div className="pp-preloader-bar">
          <span />
        </div>
        <span className="pp-preloader-label mono">Parth Panchal</span>
      </div>
    </div>
  );
}
