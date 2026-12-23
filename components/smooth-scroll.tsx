"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useGraphics } from "./graphics";

export function SmoothScroll() {
  const pathname = usePathname();
  const { preference } = useGraphics();

  useEffect(() => {
    if (preference === "performance") return;
    const media = matchMedia(
      "(min-width: 1000px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    let generation = 0;
    let dispose: (() => void) | undefined;

    async function configure() {
      const request = ++generation;
      dispose?.();
      dispose = undefined;
      if (!media.matches) return;

      const [{ default: Lenis }, { gsap }, { ScrollTrigger }] = await Promise.all([
        import("lenis"),
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (request !== generation) return;

      gsap.registerPlugin(ScrollTrigger);
      const root = document.documentElement;
      const lenis = new Lenis({
        prevent: (node) => Boolean(node.closest("dialog:modal, .studio-action-list")),
      });
      const syncNativeJump = () => {
        // A native jump can arrive while the wheel animation still owns the scroll.
        if (Math.abs(lenis.actualScroll - lenis.animatedScroll) > window.innerHeight / 2) {
          lenis.reset();
        }
      };
      const tick = (seconds: number) => {
        syncNativeJump();
        lenis.raf(seconds * 1000);
      };
      root.classList.add("lenis-active");
      lenis.on("virtual-scroll", syncNativeJump);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.lagSmoothing(0);
      gsap.ticker.add(tick);

      function scrollToAnchor(event: MouseEvent) {
        if (
          pathname !== "/" ||
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          !(event.target instanceof Element)
        )
          return;

        const link = event.target.closest<HTMLAnchorElement>('a[href^="#"], a[href^="/#"]');
        if (
          !link?.hash ||
          (link.target && link.target !== "_self") ||
          link.hasAttribute("download")
        )
          return;

        let id: string;
        try {
          id = decodeURIComponent(link.hash.slice(1));
        } catch {
          return;
        }
        const target = document.getElementById(id);
        if (!target) return;
        event.preventDefault();
        if (link.hash !== window.location.hash) history.pushState(history.state, "", link.hash);
        const skip = link.classList.contains("skip-link");
        const focusTarget = skip
          ? target
          : (target.querySelector<HTMLElement>("h1, h2, h3") ?? target);
        if (!focusTarget.matches("a[href], button, [tabindex]")) focusTarget.tabIndex = -1;
        if (link.closest("dialog:modal"))
          queueMicrotask(() => focusTarget.focus({ preventScroll: true }));
        else focusTarget.focus({ preventScroll: true });
        const offset =
          (parseFloat(getComputedStyle(root).getPropertyValue("--nav-height")) || 0) + 16;
        lenis.scrollTo(target.getBoundingClientRect().top + window.scrollY - offset, {
          immediate: skip,
        });
      }

      document.addEventListener("click", scrollToAnchor, true);
      const cancelScroll = () => lenis.reset();
      window.addEventListener("popstate", cancelScroll);
      dispose = () => {
        document.removeEventListener("click", scrollToAnchor, true);
        window.removeEventListener("popstate", cancelScroll);
        gsap.ticker.remove(tick);
        gsap.ticker.lagSmoothing(500, 33);
        lenis.destroy();
        root.classList.remove("lenis-active");
      };
    }

    const update = () => {
      void configure();
    };
    update();
    media.addEventListener("change", update);
    return () => {
      generation++;
      media.removeEventListener("change", update);
      dispose?.();
    };
  }, [pathname, preference]);

  return null;
}
