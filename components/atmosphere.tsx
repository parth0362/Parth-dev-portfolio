"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useGraphics } from "./graphics";

const colors = {
  studio: [144, 113, 76],
  work: [136, 105, 88],
  experience: [86, 112, 110],
  architecture: [100, 115, 116],
  stack: [102, 120, 129],
  lab: [76, 111, 99],
  creative: [144, 107, 72],
  about: [115, 110, 100],
  contact: [151, 108, 70],
  study: [114, 106, 94],
  clay: [151, 103, 93],
  clinic: [124, 108, 143],
  sage: [87, 120, 102],
  umber: [149, 108, 77],
};

export function Atmosphere() {
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { tier } = useGraphics();
  const spotlightEnabled = tier !== "low";

  useEffect(() => {
    const stage = ref.current;
    if (!stage) return;
    const responsive = matchMedia(
      "(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)",
    );
    const reduced = matchMedia("(prefers-reduced-motion:reduce)");
    const bands = [...document.querySelectorAll<HTMLElement>("[data-light]")];
    const initial = pathname === "/" ? colors.studio : colors.study;
    const current = [...initial];
    let x = 0,
      y = 0,
      tx = 0,
      ty = 0,
      scroll = 0,
      desired = 0;
    let lightX = 0,
      lightY = 0,
      lightTargetX = 0,
      lightTargetY = 0,
      lit = false;
    let target = initial;
    let frame = 0,
      measure = true;
    let lastDraw: number | undefined;

    const schedule = () => {
      if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
    };
    function draw(now: number) {
      frame = 0;
      const elapsed = Math.min(140, now - (lastDraw ?? now - 16));
      lastDraw = now;
      if (measure) {
        const line = innerHeight * 0.42;
        const band = bands.findLast((entry) => entry.getBoundingClientRect().top <= line);
        const name = band?.dataset.light as keyof typeof colors | undefined;
        target = name ? (colors[name] ?? initial) : initial;
        const range = document.documentElement.scrollHeight - innerHeight;
        desired = range > 0 ? Math.min(1, Math.max(0, scrollY / range)) : 0;
        measure = false;
      }
      const mix = reduced.matches ? 1 : 1 - Math.exp(-elapsed / 115);
      const approach = (from: number, to: number) => from + (to - from) * mix;
      x = approach(x, tx);
      y = approach(y, ty);
      scroll = approach(scroll, desired);
      if (lit) {
        const lightMix = 1 - Math.exp(-elapsed / 68);
        lightX += (lightTargetX - lightX) * lightMix;
        lightY += (lightTargetY - lightY) * lightMix;
        stage!.style.setProperty("--light-x", `${lightX.toFixed(1)}px`);
        stage!.style.setProperty("--light-y", `${lightY.toFixed(1)}px`);
      }
      current.forEach((channel, i) => {
        current[i] = approach(channel, target[i]);
      });
      stage!.style.setProperty("--ambient-x", `${x.toFixed(2)}px`);
      stage!.style.setProperty("--ambient-y", `${y.toFixed(2)}px`);
      stage!.style.setProperty("--ambient-color", current.map(Math.round).join(" "));
      stage!.style.setProperty("--reading-progress", scroll.toFixed(4));
      if (
        Math.abs(tx - x) + Math.abs(ty - y) > 0.4 ||
        (lit && Math.abs(lightTargetX - lightX) + Math.abs(lightTargetY - lightY) > 0.35) ||
        Math.abs(scroll - desired) > 0.0005 ||
        current.some((v, i) => Math.abs(v - target[i]) > 0.5)
      )
        schedule();
    }
    const update = () => {
      measure = true;
      schedule();
    };
    const move = (event: PointerEvent) => {
      if (!spotlightEnabled || !responsive.matches || event.pointerType !== "mouse") return;
      tx = (event.clientX - innerWidth / 2) * 0.28;
      ty = (event.clientY - innerHeight / 2) * 0.24;
      lightTargetX = event.clientX;
      lightTargetY = event.clientY;
      if (!lit) {
        lightX = lightTargetX;
        lightY = lightTargetY;
        lit = true;
        stage.dataset.spotlight = "on";
      }
      schedule();
    };
    const reset = () => {
      tx = ty = 0;
      lit = false;
      lastDraw = undefined;
      stage.dataset.spotlight = "off";
      update();
    };
    const resize = new ResizeObserver(update);
    resize.observe(document.body);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("resize", reset);
    window.addEventListener("blur", reset);
    responsive.addEventListener("change", reset);
    reduced.addEventListener("change", reset);
    document.addEventListener("visibilitychange", reset);
    document.documentElement.addEventListener("pointerleave", reset);
    schedule();
    return () => {
      stage.dataset.spotlight = "off";
      if (frame) cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("resize", reset);
      window.removeEventListener("blur", reset);
      responsive.removeEventListener("change", reset);
      reduced.removeEventListener("change", reset);
      document.removeEventListener("visibilitychange", reset);
      document.documentElement.removeEventListener("pointerleave", reset);
    };
  }, [pathname, spotlightEnabled]);

  return (
    <div className="atmosphere" ref={ref} data-quality={tier} aria-hidden="true">
      <div className="atmosphere-field">
        <i />
        <b />
        <span className="atmosphere-spotlight" />
      </div>
      <div className="reading-progress">
        <i />
      </div>
    </div>
  );
}
