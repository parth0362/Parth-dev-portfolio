"use client";

import { useEffect } from "react";
import { useGraphics } from "./graphics";

const motionQuery =
  "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

function trackTilt(card: HTMLElement) {
  const art = card.matches(".art-detail")
    ? card
    : card.querySelector<HTMLElement>(".project-feature-art");
  const surface = art?.querySelector<HTMLElement>(".art-surface") ?? card;
  const target = art ?? card;
  let frame = 0;
  let x = 0;
  let y = 0;
  let nextX = 0;
  let nextY = 0;

  function animate() {
    x += (nextX - x) * 0.2;
    y += (nextY - y) * 0.2;
    const moving = Math.abs(nextX - x) + Math.abs(nextY - y) > 0.002;
    if (!moving) {
      x = nextX;
      y = nextY;
    }
    target.style.setProperty("--tilt-x", `${-y * 4}deg`);
    target.style.setProperty("--tilt-y", `${x * 4.8}deg`);
    target.style.setProperty("--parallax-x", `${x * 16}px`);
    target.style.setProperty("--parallax-y", `${y * 13}px`);
    frame = moving ? requestAnimationFrame(animate) : 0;
  }

  function leave() {
    nextX = nextY = 0;
    delete target.dataset.tiltActive;
    if (!frame) frame = requestAnimationFrame(animate);
  }

  function move(event: PointerEvent) {
    if (event.pointerType !== "mouse") return;
    // On the homepage, the project link covers the art.
    const rect = surface.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / Math.max(rect.width, 1);
    const ny = (event.clientY - rect.top) / Math.max(rect.height, 1);
    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) {
      if (target.dataset.tiltActive) leave();
      return;
    }
    nextX = nx * 2 - 1;
    nextY = ny * 2 - 1;
    target.dataset.tiltActive = "true";
    target.style.setProperty("--glare-x", `${nx * 100}%`);
    target.style.setProperty("--glare-y", `${ny * 100}%`);
    if (!frame) frame = requestAnimationFrame(animate);
  }

  card.addEventListener("pointermove", move, { passive: true });
  card.addEventListener("pointerleave", leave);
  return () => {
    cancelAnimationFrame(frame);
    card.removeEventListener("pointermove", move);
    card.removeEventListener("pointerleave", leave);
    delete target.dataset.tiltActive;
    for (const property of [
      "--tilt-x",
      "--tilt-y",
      "--parallax-x",
      "--parallax-y",
      "--glare-x",
      "--glare-y",
    ]) {
      target.style.removeProperty(property);
    }
  };
}

export function ProjectTilt() {
  const { preference } = useGraphics();
  useEffect(() => {
    if (preference === "performance") return;
    const media = matchMedia(motionQuery);
    let cleanups: (() => void)[] = [];
    function configure() {
      cleanups.forEach((cleanup) => cleanup());
      const cards = document.querySelectorAll<HTMLElement>(
        ".project-feature, .experience-role, .case-header .project-artwork.art-detail",
      );
      cleanups = media.matches ? Array.from(cards, trackTilt) : [];
    }
    configure();
    media.addEventListener("change", configure);
    return () => {
      media.removeEventListener("change", configure);
      cleanups.forEach((cleanup) => cleanup());
    };
  }, [preference]);
  return null;
}
