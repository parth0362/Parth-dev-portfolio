"use client";

import { useEffect, useState } from "react";

const sessionKey = "portfolio-preloader-seen";

export function Preloader() {
  const [phase, setPhase] = useState<"active" | "leaving" | null>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      if (sessionStorage.getItem(sessionKey)) return;
    } catch {
      // The intro can play when session storage is unavailable.
    }

    let leaveTimer = 0;
    let doneTimer = 0;
    const frame = requestAnimationFrame(() => {
      setPhase("active");
      leaveTimer = window.setTimeout(() => setPhase("leaving"), 820);
      doneTimer = window.setTimeout(() => {
        setPhase(null);
        try {
          sessionStorage.setItem(sessionKey, "1");
        } catch {
          // The page stays usable when session storage is unavailable.
        }
      }, 1320);
    });

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (!phase) return null;

  return (
    <div className="pp-preloader" data-phase={phase} aria-hidden="true">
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
