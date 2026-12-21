"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

const DeveloperTerminal = dynamic(() => import("./terminal"), { ssr: false });

export function openTerminal(opener?: HTMLElement | null) {
  window.dispatchEvent(new CustomEvent("portfolio:terminal", { detail: opener }));
}

export function openStudio(control: "explore" | "lighting" = "explore") {
  if (location.pathname === "/") {
    window.dispatchEvent(new CustomEvent("portfolio:studio", { detail: control }));
  } else {
    location.assign(control === "lighting" ? "/#studio-lighting" : "/#explore-studio");
  }
}

export function PortfolioTools({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<{ id: number; opener: HTMLElement | null } | null>(null);
  const nextId = useRef(0);
  useEffect(() => {
    function open(event: Event) {
      const requested = (event as CustomEvent<HTMLElement | null>).detail;
      const focused = document.activeElement;
      setRequest({
        id: nextId.current++,
        opener: requested ?? (focused instanceof HTMLElement ? focused : null),
      });
    }
    window.addEventListener("portfolio:terminal", open);
    return () => window.removeEventListener("portfolio:terminal", open);
  }, []);

  return (
    <>
      {children}
      {request && (
        <DeveloperTerminal
          key={request.id}
          opener={request.opener}
          onClose={() => setRequest((active) => (active?.id === request.id ? null : active))}
        />
      )}
    </>
  );
}
