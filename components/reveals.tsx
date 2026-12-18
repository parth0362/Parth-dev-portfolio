"use client";

import { useEffect } from "react";

export function Reveals() {
  useEffect(() => {
    let dispose: (() => void) | undefined;
    let cancelled = false;

    async function setup() {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const home = Boolean(document.querySelector("[data-studio-story]"));
        let alreadyPlayed = false;
        if (home) {
          try {
            alreadyPlayed = Boolean(sessionStorage.getItem("portfolio-title-seen"));
            sessionStorage.setItem("portfolio-title-seen", "true");
          } catch {
            /* A fresh entrance still works without storage. */
          }
        }
        if (!alreadyPlayed && window.scrollY < 80) {
          const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
          const lines = document.querySelectorAll("[data-intro-line]");
          const details = document.querySelectorAll("[data-intro]");
          if (lines.length)
            intro.from(
              lines,
              { yPercent: 92, duration: 0.74, stagger: 0.1, clearProps: "transform" },
              0,
            );
          if (details.length)
            intro.from(
              details,
              {
                y: 13,
                opacity: 0.42,
                duration: 0.55,
                stagger: 0.075,
                clearProps: "transform,opacity",
              },
              0.15,
            );
        }
        for (const element of document.querySelectorAll("[data-reveal]")) {
          if (element.getBoundingClientRect().top < window.innerHeight * 0.9) continue;
          const artwork = element.querySelector(".art-surface");
          if (artwork && element.classList.contains("project-feature")) {
            gsap.from(artwork, {
              clipPath: "inset(0 0 10% 0)",
              duration: 0.7,
              ease: "power3.out",
              clearProps: "clipPath",
              scrollTrigger: { trigger: element, start: "top 91%", once: true },
            });
            continue;
          }
          gsap.from(element, {
            y: 18,
            opacity: 0.76,
            duration: 0.56,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: { trigger: element, start: "top 94%", once: true },
          });
        }
      });
      media.add(
        "(min-width: 1000px) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
        () => {
          for (const art of document.querySelectorAll(".project-feature-art")) {
            const device = art.querySelector(".art-surface");
            if (!device) continue;
            gsap.fromTo(
              device,
              { "--art-motion": 9 },
              {
                "--art-motion": -9,
                ease: "none",
                scrollTrigger: {
                  trigger: art,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 0.45,
                },
              },
            );
          }
        },
      );
      dispose = () => media.revert();
    }
    void setup();
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);
  return null;
}
