"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const interactiveTargets = "a[href], button, summary, [data-cursor]";
const nativeTargets =
  "input, textarea, select, [contenteditable]:not([contenteditable='false']), [data-native-cursor], .skip-link";

const labels: Record<string, string> = {
  project: "VIEW PROJECT",
  studio: "EXPLORE",
  drag: "DRAG",
  grab: "GRAB",
  technology: "SELECT",
  connection: "EXPLORE",
  poster: "VIEW",
  external: "OPEN",
};

export function Cursor() {
  const markerRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const probeRef = useRef<((settle?: boolean) => void) | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const marker = markerRef.current;
    const label = labelRef.current;
    if (!marker || !label) return;
    const root = document.documentElement;
    const host = marker.parentNode;
    const sibling = marker.nextSibling;
    const media = matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    let location: { x: number; y: number } | null = null;
    let ringX = 0,
      ringY = 0;
    let glowX = 0,
      glowY = 0;
    let frame = 0,
      probeUntil = 0;
    let needsProbe = false;
    let dragging = false;
    let textGesture = false;
    let magnet: HTMLElement | null = null;

    function moveToLayer(dialog: Element | null) {
      const node = marker!;
      if (dialog && node.parentNode !== dialog) {
        dialog.appendChild(node);
      } else if (!dialog && host && node.parentNode !== host) {
        host.insertBefore(node, sibling?.parentNode === host ? sibling : null);
      }
    }

    function clearMagnet() {
      magnet?.style.removeProperty("--magnet-x");
      magnet?.style.removeProperty("--magnet-y");
      magnet = null;
    }

    function setVisible(show: boolean) {
      if (marker!.dataset.visible === String(show)) return;
      marker!.dataset.visible = String(show);
      if (show) {
        root.dataset.customCursor = "true";
        ringX = glowX = location!.x;
        ringY = glowY = location!.y;
      } else {
        delete root.dataset.customCursor;
        clearMagnet();
      }
    }

    function probe() {
      if (!location || !media.matches || document.hidden) {
        setVisible(false);
        return;
      }
      const { x, y } = location;
      const target = document.elementFromPoint(x, y);
      moveToLayer(target?.closest("dialog:modal") ?? null);
      if (
        !target ||
        target.closest(nativeTargets) ||
        textGesture ||
        window.getSelection()?.type === "Range"
      ) {
        setVisible(false);
        return;
      }
      const tone =
        target.closest<HTMLElement>("[data-cursor-tone]")?.dataset.cursorTone ?? "surface";
      if (marker!.dataset.tone !== tone) marker!.dataset.tone = tone;
      const interactive = target.closest<HTMLElement>(interactiveTargets);
      const kind = dragging
        ? "drag"
        : (interactive?.dataset.cursor ?? (interactive ? "action" : "point"));
      if (marker!.dataset.kind !== kind) {
        marker!.dataset.kind = kind;
        label!.textContent = labels[kind] ?? "";
      }
      marker!.dataset.edge = x > window.innerWidth - 124 ? "right" : "normal";
      marker!.style.setProperty("--point-x", x + "px");
      marker!.style.setProperty("--point-y", y + "px");
      setVisible(true);

      const nextMagnet =
        interactive &&
        (interactive.hasAttribute("data-magnetic") ||
          interactive.matches(".button, .studio-explore, .back-top"))
          ? interactive
          : null;
      if (nextMagnet !== magnet) {
        clearMagnet();
        magnet = nextMagnet;
      }
      if (magnet) {
        // Use the resting hit target so the visual offset does not feed back into measurement.
        const { left, top, width, height } = magnet.getBoundingClientRect();
        const appliedX = parseFloat(magnet.style.getPropertyValue("--magnet-x")) || 0;
        const appliedY = parseFloat(magnet.style.getPropertyValue("--magnet-y")) || 0;
        const offset = (value: number) => Math.max(-8, Math.min(8, value * 0.18)) + "px";
        magnet.style.setProperty("--magnet-x", offset(x - left + appliedX - width / 2));
        magnet.style.setProperty("--magnet-y", offset(y - top + appliedY - height / 2));
      }
    }

    function draw(now: number) {
      frame = 0;
      if (needsProbe || now < probeUntil) {
        needsProbe = false;
        probe();
      }
      if (!location) return;
      const { x, y } = location;
      ringX += (x - ringX) * 0.24;
      ringY += (y - ringY) * 0.24;
      glowX += (x - glowX) * 0.11;
      glowY += (y - glowY) * 0.11;
      marker!.style.setProperty("--ring-x", ringX + "px");
      marker!.style.setProperty("--ring-y", ringY + "px");
      marker!.style.setProperty("--glow-x", glowX + "px");
      marker!.style.setProperty("--glow-y", glowY + "px");
      if (
        now < probeUntil ||
        Math.abs(x - ringX) + Math.abs(y - ringY) > 0.3 ||
        Math.abs(x - glowX) + Math.abs(y - glowY) > 0.5
      ) {
        frame = requestAnimationFrame(draw);
      }
    }

    function schedule(settle = false) {
      if (!location) return;
      needsProbe = true;
      if (settle) probeUntil = performance.now() + 430;
      if (!frame) frame = requestAnimationFrame(draw);
    }

    const reset = () => {
      location = null;
      dragging = textGesture = false;
      delete marker.dataset.pressed;
      setVisible(false);
      if (frame) cancelAnimationFrame(frame);
      frame = probeUntil = 0;
    };
    const move = (event: PointerEvent) => {
      if (!media.matches || event.pointerType !== "mouse") return;
      location = { x: event.clientX, y: event.clientY };
      schedule();
    };
    const down = (event: PointerEvent) => {
      if (!media.matches || event.pointerType !== "mouse") {
        reset();
        return;
      }
      if (!(event.target instanceof Element) || event.button !== 0) return;
      dragging = Boolean(event.target.closest("[data-drag-cursor]"));
      textGesture =
        !event.target.closest(interactiveTargets) &&
        Boolean(event.target.closest("p,h1,h2,h3,li,figcaption"));
      marker.dataset.pressed = "true";
      schedule();
    };
    const up = () => {
      dragging = textGesture = false;
      delete marker.dataset.pressed;
      schedule(true);
    };
    const update = () => schedule();
    const settle = () => schedule(true);
    const visibility = () => {
      if (document.hidden) reset();
    };
    const mutations = new MutationObserver(settle);
    mutations.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-cursor", "open", "hidden"],
    });
    probeRef.current = schedule;

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("pointercancel", reset);
    window.addEventListener("blur", reset);
    window.addEventListener("scroll", update, { passive: true, capture: true });
    window.addEventListener("resize", update);
    document.addEventListener("selectionchange", update);
    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("transitionend", update);
    root.addEventListener("pointerleave", reset);
    media.addEventListener("change", reset);
    return () => {
      probeRef.current = null;
      mutations.disconnect();
      reset();
      moveToLayer(null);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", reset);
      window.removeEventListener("blur", reset);
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
      document.removeEventListener("selectionchange", update);
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("transitionend", update);
      root.removeEventListener("pointerleave", reset);
      media.removeEventListener("change", reset);
    };
  }, []);

  useEffect(() => {
    probeRef.current?.(true);
  }, [pathname]);

  return (
    <div className="custom-cursor" ref={markerRef} data-visible="false" aria-hidden="true">
      <div className="cursor-glow" />
      <div className="cursor-dot" />
      <div className="cursor-follower">
        <span className="cursor-ring" />
        <span className="cursor-label mono" ref={labelRef} />
      </div>
    </div>
  );
}
