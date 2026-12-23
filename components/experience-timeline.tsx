"use client";

import { useEffect } from "react";

export function ExperienceTimeline() {
  useEffect(() => {
    const timeline = document.querySelector<HTMLElement>(".experience-timeline");
    const progress = timeline?.querySelector<HTMLElement>(".experience-timeline-progress");
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(".experience-role"));
    if (!timeline || !progress || !nodes.length) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      progress.style.transform = "scaleY(1)";
      nodes.forEach((n) => (n.dataset.timelineActive = "true"));
      return;
    }

    let dispose: (() => void) | undefined;
    let cancelled = false;

    async function setup() {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const tl = gsap.fromTo(
        progress!,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: {
            trigger: timeline,
            start: "top 78%",
            end: "bottom 58%",
            scrub: 0.35,
            onUpdate: (self) => {
              const p = self.progress;
              nodes.forEach((node, idx) => {
                const threshold = nodes.length === 1 ? 0.1 : (idx / nodes.length) * 0.65 + 0.08;
                node.dataset.timelineActive = p >= threshold ? "true" : "false";
              });
            },
          },
        },
      );

      dispose = () => {
        tl.scrollTrigger?.kill();
        tl.kill();
      };
    }

    void setup();
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);

  return null;
}
