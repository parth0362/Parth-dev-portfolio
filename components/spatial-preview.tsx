"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { SceneBoundary, supportsWebGL } from "./webgl";
import { useGraphics } from "./graphics";

const SpatialCanvas = dynamic(() => import("./spatial-canvas"), { ssr: false });

type Scene = "education" | "contact" | "architecture" | "globe";

const candidates = new Map<string, { ratio: number; activate: (active: boolean) => void }>();
let current: string | undefined;

function updateBudget() {
  let next = current && (candidates.get(current)?.ratio ?? 0) > 0.19 ? current : undefined;
  for (const [id, candidate] of candidates) {
    if (
      candidate.ratio > 0.19 &&
      (!next || candidate.ratio > (candidates.get(next)?.ratio ?? 0) + 0.12)
    )
      next = id;
  }
  if (document.hidden) next = undefined;
  if (next === current) return;
  if (current) candidates.get(current)?.activate(false);
  current = next;
  if (next) candidates.get(next)?.activate(true);
}

export function SpatialPreview({
  scene,
  children,
  active,
  onSelect,
  className = "",
}: {
  scene: Scene;
  children: ReactNode;
  active?: number;
  onSelect?: (index: number) => void;
  className?: string;
}) {
  const id = useId();
  const { preference, tier } = useGraphics();
  const node = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const failed = useRef(false);
  const activate = useCallback((next: boolean) => {
    if (!next) setReady(false);
    setEnabled(next && !failed.current);
  }, []);
  const onReady = useCallback(() => setReady(true), []);
  const onFailure = useCallback(() => {
    failed.current = true;
    candidates.delete(id);
    activate(false);
    updateBudget();
  }, [activate, id]);

  useEffect(() => {
    const element = node.current;
    if (!element) return;
    const desktop = matchMedia("(min-width: 1000px) and (pointer: fine)");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new IntersectionObserver(
      ([entry]) => {
        const item = candidates.get(id);
        if (item) {
          item.ratio = entry.intersectionRatio;
          updateBudget();
        }
      },
      { threshold: [0, 0.2, 0.35, 0.55, 0.7, 0.85, 1] },
    );
    const configure = () => {
      observer.disconnect();
      if (desktop.matches && !motion.matches && preference !== "performance" && !failed.current) {
        candidates.set(id, {
          ratio: 0,
          activate: (next) => {
            if (!next || supportsWebGL()) activate(next);
          },
        });
        observer.observe(element);
      } else {
        candidates.delete(id);
        activate(false);
        updateBudget();
      }
    };
    configure();
    desktop.addEventListener("change", configure);
    motion.addEventListener("change", configure);
    document.addEventListener("visibilitychange", updateBudget);
    return () => {
      observer.disconnect();
      desktop.removeEventListener("change", configure);
      motion.removeEventListener("change", configure);
      document.removeEventListener("visibilitychange", updateBudget);
      candidates.delete(id);
      updateBudget();
    };
  }, [activate, id, preference]);

  return (
    <div
      className={`spatial-preview spatial-${scene} ${className}`}
      ref={node}
      data-renderer={ready ? "webgl" : "preview"}
    >
      <div className="spatial-fallback">{children}</div>
      {enabled && (
        <div className="spatial-canvas" aria-hidden="true" data-cursor="spatial">
          <SceneBoundary onFailure={onFailure}>
            <SpatialCanvas
              key={scene}
              scene={scene}
              rich={tier === "high"}
              active={active ?? 0}
              onSelect={onSelect}
              onReady={onReady}
              onFailure={onFailure}
            />
          </SceneBoundary>
        </div>
      )}
    </div>
  );
}
