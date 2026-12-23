"use client";

import { useEffect } from "react";

function splitHeadingLines(heading: HTMLElement) {
  if (heading.dataset.linesSplit === "true") return () => {};
  const originalHTML = heading.innerHTML;
  const parts: Node[][] = [[]];

  heading.childNodes.forEach((node) => {
    if (node.nodeType === Node.ELEMENT_NODE && (node as Element).tagName === "BR") {
      parts.push([]);
    } else {
      parts[parts.length - 1].push(node.cloneNode(true));
    }
  });

  const nonEmpty = parts.filter((group) =>
    group.some((n) => (n.textContent ?? "").trim().length > 0),
  );
  if (nonEmpty.length === 0) return () => {};

  heading.innerHTML = "";
  nonEmpty.forEach((group) => {
    const mask = document.createElement("span");
    mask.className = "line-reveal-mask";
    const inner = document.createElement("span");
    inner.className = "line-reveal-inner";
    group.forEach((n) => inner.appendChild(n));
    mask.appendChild(inner);
    heading.appendChild(mask);
  });
  heading.dataset.linesSplit = "true";

  return () => {
    heading.innerHTML = originalHTML;
    delete heading.dataset.linesSplit;
  };
}

export function Reveals() {
  useEffect(() => {
    const nav = document.querySelector(".case-index nav");
    if (!nav) return;
    const editorial = nav.closest(".case-editorial");
    if (!editorial) return;
    const chapters = Array.from(
      editorial.querySelectorAll<HTMLElement>(".case-chapter[id]"),
    ).flatMap((section) => {
      const link = nav.querySelector<HTMLAnchorElement>(`a[href="#${section.id}"]`);
      return link ? [{ link, section }] : [];
    });
    if (!chapters.length) return;

    let frame = 0;
    let current: HTMLAnchorElement | undefined;
    function update() {
      frame = 0;
      const headerBottom =
        document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0;
      const readingLine = headerBottom + Math.min(innerHeight * 0.18, 120);
      const visible = chapters.filter(({ section }) => {
        const { top, bottom } = section.getBoundingClientRect();
        return top < innerHeight && bottom > headerBottom;
      });
      const next = (
        visible.findLast(({ section }) => section.getBoundingClientRect().top <= readingLine) ??
        visible[0]
      )?.link;
      if (next === current) return;
      current?.removeAttribute("aria-current");
      next?.setAttribute("aria-current", "location");
      current = next;
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
      current?.removeAttribute("aria-current");
    };
  }, []);

  useEffect(() => {
    let dispose: (() => void) | undefined;
    let cancelled = false;
    const restores: Array<() => void> = [];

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
        if (window.scrollY < 100) {
          const preloaderActive = Boolean(document.querySelector(".pp-preloader"));
          const delay = preloaderActive ? 0.58 : 0.05;
          const intro = gsap.timeline({ defaults: { ease: "power3.out" }, delay });
          const lines = document.querySelectorAll("[data-intro-line]");
          const details = document.querySelectorAll("[data-intro]");
          if (lines.length) {
            intro.from(
              lines,
              {
                yPercent: 105,
                opacity: 0,
                duration: 0.82,
                stagger: 0.12,
                clearProps: "transform,opacity",
              },
              0,
            );
          }
          if (details.length) {
            intro.from(
              details,
              {
                y: 18,
                opacity: 0,
                duration: 0.62,
                stagger: 0.08,
                clearProps: "transform,opacity",
              },
              0.18,
            );
          }
        }

        // Line-by-line reveal for section headings
        const headings = document.querySelectorAll<HTMLElement>("main section h2");
        headings.forEach((heading) => {
          if (home && heading.getBoundingClientRect().top < window.innerHeight * 0.72) return;
          const restore = splitHeadingLines(heading);
          restores.push(restore);
          const inners = heading.querySelectorAll<HTMLElement>(".line-reveal-inner");
          if (!inners.length) return;
          gsap.from(inners, {
            yPercent: 108,
            opacity: 0,
            duration: 0.78,
            stagger: 0.11,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: heading,
              start: "top 90%",
              once: true,
            },
          });
        });

        // Fade and slide in sections / revealed blocks on scroll
        for (const element of document.querySelectorAll("[data-reveal]")) {
          if (element.getBoundingClientRect().top < window.innerHeight * 0.88) continue;
          const artwork = element.querySelector(".art-surface");
          if (artwork && element.classList.contains("project-feature")) {
            gsap.from(element, {
              y: 30,
              opacity: 0,
              duration: 0.75,
              ease: "power3.out",
              clearProps: "transform,opacity",
              scrollTrigger: { trigger: element, start: "top 92%", once: true },
            });
            gsap.from(artwork, {
              clipPath: "inset(0 0 12% 0)",
              duration: 0.85,
              ease: "power3.out",
              clearProps: "clipPath",
              scrollTrigger: { trigger: element, start: "top 90%", once: true },
            });
            continue;
          }
          gsap.from(element, {
            y: 26,
            opacity: 0,
            duration: 0.68,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: { trigger: element, start: "top 92%", once: true },
          });
        }

        // Section-level gentle slide & fade for major content sections without blocking inner reveals
        for (const section of document.querySelectorAll<HTMLElement>(
          "main section:not(.hero) > .shell-wide, main section:not(.hero) > .stack-track",
        )) {
          if (section.getBoundingClientRect().top < window.innerHeight * 0.88) continue;
          gsap.from(section, {
            opacity: 0.01,
            y: 22,
            duration: 0.72,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: { trigger: section, start: "top 94%", once: true },
          });
        }

        return () => {
          restores.splice(0).forEach((fn) => fn());
        };
      });

      media.add(
        "(min-width: 1000px) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
        () => {
          for (const art of document.querySelectorAll(".project-feature-art")) {
            const device = art.querySelector(".art-surface");
            if (!device) continue;
            gsap.fromTo(
              device,
              { "--art-motion": 12 },
              {
                "--art-motion": -12,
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

      dispose = () => {
        media.revert();
        restores.splice(0).forEach((fn) => fn());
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
