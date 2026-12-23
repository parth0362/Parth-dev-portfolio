"use client";

import { useEffect } from "react";

export function ProjectTilt() {
  useEffect(() => {
    const media = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    if (!media.matches) return;

    const cards = Array.from(document.querySelectorAll<HTMLElement>(".project-feature"));
    if (!cards.length) return;

    const cleanups = cards.map((card) => {
      let raf = 0;
      let targetX = 0;
      let targetY = 0;
      let currentX = 0;
      let currentY = 0;
      let glareX = 50;
      let glareY = 50;
      let active = false;

      const tick = () => {
        raf = 0;
        currentX += (targetX - currentX) * 0.14;
        currentY += (targetY - currentY) * 0.14;

        card.style.setProperty("--tilt-x", `${(-currentY * 3.1).toFixed(3)}deg`);
        card.style.setProperty("--tilt-y", `${(currentX * 3.4).toFixed(3)}deg`);
        card.style.setProperty("--parallax-x", `${(-currentX * 11).toFixed(2)}px`);
        card.style.setProperty("--parallax-y", `${(-currentY * 9).toFixed(2)}px`);
        card.style.setProperty("--glare-x", `${glareX.toFixed(1)}%`);
        card.style.setProperty("--glare-y", `${glareY.toFixed(1)}%`);
        card.style.setProperty("--tilt-active", active ? "1" : "0");

        if (
          active ||
          Math.abs(targetX - currentX) > 0.002 ||
          Math.abs(targetY - currentY) > 0.002
        ) {
          raf = requestAnimationFrame(tick);
        }
      };

      const schedule = () => {
        if (!raf) raf = requestAnimationFrame(tick);
      };

      const onMove = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        const rect = card.getBoundingClientRect();
        const nx = (event.clientX - rect.left) / Math.max(1, rect.width);
        const ny = (event.clientY - rect.top) / Math.max(1, rect.height);
        targetX = Math.max(-1, Math.min(1, nx * 2 - 1));
        targetY = Math.max(-1, Math.min(1, ny * 2 - 1));
        glareX = nx * 100;
        glareY = ny * 100;
        active = true;
        schedule();
      };

      const onLeave = () => {
        targetX = 0;
        targetY = 0;
        active = false;
        schedule();
      };

      card.addEventListener("pointermove", onMove, { passive: true });
      card.addEventListener("pointerleave", onLeave);

      return () => {
        if (raf) cancelAnimationFrame(raf);
        card.removeEventListener("pointermove", onMove);
        card.removeEventListener("pointerleave", onLeave);
        [
          "--tilt-x",
          "--tilt-y",
          "--parallax-x",
          "--parallax-y",
          "--glare-x",
          "--glare-y",
          "--tilt-active",
        ].forEach((prop) => card.style.removeProperty(prop));
      };
    });

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return null;
}
