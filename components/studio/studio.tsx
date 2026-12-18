"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { ChevronDown, Mouse, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Monogram } from "@/components/brand";
import { GraphicsControl, useGraphics } from "@/components/graphics";
import { SceneBoundary, supportsWebGL } from "@/components/webgl";
import type { MonitorView } from "./textures";
import type { CameraView } from "./canvas";

const Canvas = dynamic(() => import("./canvas"), { ssr: false });
const monitorLinks: { view: MonitorView; title: string }[] = [
  { view: "work", title: "Selected work" },
  { view: "stack", title: "Technology stack" },
  { view: "about", title: "About me" },
];

export function Studio() {
  const display = useRef<HTMLDivElement>(null);
  const actionsMenu = useRef<HTMLDetailsElement>(null);
  const monitorTimer = useRef<number | undefined>(undefined);
  const [mode, setMode] = useState<"pending" | "loading" | "live" | "fallback">("pending");
  const { tier: quality } = useGraphics();
  const [reducedMotion, setReducedMotion] = useState(false);
  const [intro, setIntro] = useState(false);
  const [skip, setSkip] = useState(0);
  const [visible, setVisible] = useState(true);
  const [cameraMode, setCameraMode] = useState<"auto" | "manual">("auto");
  const [chapter, setChapter] = useState(0);
  const [lamp, setLamp] = useState(true);
  const [tower, setTower] = useState(true);
  const [typing, setTyping] = useState(false);
  const [hint, setHint] = useState("");
  const [command, setCommand] = useState<{ id: number; view: CameraView | "auto" }>({
    id: 0,
    view: "reset",
  });
  const endIntro = useCallback(() => setIntro(false), []);
  const ready = useCallback(() => setMode("live"), []);
  const fail = useCallback(() => {
    setMode("fallback");
    setIntro(false);
  }, []);
  const changeLamp = useCallback(() => setLamp((on) => !on), []);
  const changeTower = useCallback(() => setTower((on) => !on), []);
  const changeTyping = useCallback(() => setTyping((on) => !on), []);

  useEffect(() => {
    const node = display.current;
    if (!node) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const small = window.matchMedia("(max-width: 800px), (pointer: coarse)");
    const settings = () => {
      setReducedMotion(reduced.matches);
      if (reduced.matches) setIntro(false);
    };
    const initial = requestAnimationFrame(settings);
    reduced.addEventListener("change", settings);
    let checked = false;
    const test = () => {
      if (checked) return;
      checked = true;
      if (!supportsWebGL()) {
        fail();
        return;
      }
      if (!small.matches && !reduced.matches) {
        try {
          if (!sessionStorage.getItem("portfolio-studio-seen")) {
            sessionStorage.setItem("portfolio-studio-seen", "1");
            setIntro(true);
          }
        } catch {
          /* The intro is optional when storage is unavailable. */
        }
      }
      setMode("loading");
    };
    let intersecting = true;
    let paint = 0;
    let idle = 0;
    let timer = 0;
    function queueStudio() {
      if (
        checked ||
        paint ||
        idle ||
        timer ||
        !intersecting ||
        document.hidden ||
        document.readyState !== "complete"
      )
        return;
      const start = () => {
        idle = timer = 0;
        if (intersecting && !document.hidden) test();
      };
      // Let the poster and headline paint before initializing the renderer and compiling shaders.
      paint = requestAnimationFrame(() => {
        paint = requestAnimationFrame(() => {
          paint = 0;
          if (typeof window.requestIdleCallback === "function")
            idle = window.requestIdleCallback(start, { timeout: 850 });
          else timer = window.setTimeout(start, 120);
        });
      });
    }
    const checkVisibility = () => {
      setVisible(intersecting && !document.hidden);
      queueStudio();
    };
    document.addEventListener("visibilitychange", checkVisibility);
    window.addEventListener("load", queueStudio);
    const observer = new IntersectionObserver(
      ([entry]) => {
        intersecting = entry.isIntersecting;
        checkVisibility();
      },
      { rootMargin: "130px" },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", checkVisibility);
      window.removeEventListener("load", queueStudio);
      cancelAnimationFrame(paint);
      if (idle) window.cancelIdleCallback(idle);
      clearTimeout(timer);
      cancelAnimationFrame(initial);
      reduced.removeEventListener("change", settings);
      clearTimeout(monitorTimer.current);
    };
  }, [fail]);

  const openMonitor = useCallback(
    (view: MonitorView) => {
      setCommand((previous) => ({ id: previous.id + 1, view }));
      clearTimeout(monitorTimer.current);
      const navigate = () => {
        const target = document.getElementById(view);
        if (!target) return;
        if (window.location.hash !== "#" + view) window.history.pushState(null, "", "#" + view);
        target.scrollIntoView({ behavior: reducedMotion ? "instant" : "smooth" });
        const heading = target.querySelector("h2");
        heading?.setAttribute("tabindex", "-1");
        heading?.focus({ preventScroll: true });
      };
      if (reducedMotion) navigate();
      else monitorTimer.current = window.setTimeout(navigate, 320);
    },
    [reducedMotion],
  );

  const closeActions = () => {
    if (actionsMenu.current) actionsMenu.current.open = false;
  };
  const turn = (view: CameraView | "auto") => {
    clearTimeout(monitorTimer.current);
    endIntro();
    setHint("");
    setCommand((previous) => ({ id: previous.id + 1, view }));
  };

  return (
    <div className="studio" data-mode={mode} data-quality={quality} data-camera={cameraMode}>
      <div className="studio-display" ref={display}>
        <Image
          className="studio-poster"
          src="/studio-preview.webp"
          alt=""
          fill
          sizes="(max-width: 800px) 95vw, 65vw"
          preload
        />
        {(mode === "loading" || mode === "live") && (
          <div
            className="studio-canvas"
            data-drag-cursor=""
            data-cursor={hint ? "action" : "studio"}
            style={hint ? { cursor: "pointer" } : undefined}
            aria-hidden="true"
          >
            <SceneBoundary onFailure={fail}>
              <Canvas
                lite={quality !== "high"}
                low={quality === "low"}
                visible={visible}
                lamp={lamp}
                tower={tower}
                typing={typing}
                onLamp={changeLamp}
                onTower={changeTower}
                onTyping={changeTyping}
                onMonitor={openMonitor}
                onHint={setHint}
                onReady={ready}
                onFailure={fail}
                command={command}
                reducedMotion={reducedMotion}
                intro={intro}
                skip={skip}
                onIntroEnd={endIntro}
                onMode={setCameraMode}
                onChapter={setChapter}
              />
            </SceneBoundary>
          </div>
        )}
        {intro && mode === "live" && <Monogram className="studio-intro-mark" />}
        {hint && mode === "live" && <span className="studio-hint">{hint}</span>}
        {intro && mode === "live" && (
          <button
            className="skip-intro"
            type="button"
            onClick={() => {
              endIntro();
              setSkip((count) => count + 1);
            }}
          >
            Skip intro
          </button>
        )}
      </div>
      {mode === "live" && (
        <div className="studio-progress" aria-hidden="true">
          <span>
            {cameraMode === "manual"
              ? "Studio exploration"
              : ["Arrival", "The workstation", "Desk and tools", "The displays", "Selected work"][
                  chapter
                ]}
          </span>
          <span className="studio-ticks">
            {Array.from({ length: 5 }, (_, i) => (
              <i key={i} data-current={cameraMode === "auto" && i <= chapter} />
            ))}
          </span>
        </div>
      )}
      <div className="studio-controls" role="group" aria-label="Workspace controls">
        {mode === "live" ? (
          <span className="drag-hint">
            <Mouse size={20} aria-hidden="true" /> Drag to explore
          </span>
        ) : (
          <span className="drag-hint">
            {mode === "fallback" ? "Workspace preview" : "Developer workspace"}
          </span>
        )}
        {mode === "live" && (
          <button type="button" onClick={() => turn("reset")}>
            <RotateCcw size={18} /> Reset view
          </button>
        )}
        {mode === "live" && !reducedMotion && (
          <button
            className="studio-auto-button"
            type="button"
            aria-pressed={cameraMode === "auto"}
            onClick={() => turn("auto")}
          >
            Follow scroll
          </button>
        )}
        {mode === "live" && (
          <div className="studio-shot-list" role="group" aria-label="Camera shots">
            {(
              [
                ["reset", "Overview"],
                ["monitors", "Monitors"],
                ["desk", "Desk"],
              ] as const
            ).map(([view, label]) => (
              <button
                type="button"
                key={view}
                aria-pressed={cameraMode === "manual" && command.view === view}
                onClick={() => turn(view)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <details
          ref={actionsMenu}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              closeActions();
              actionsMenu.current?.querySelector("summary")?.focus();
            }
          }}
        >
          <summary>
            Studio controls <ChevronDown size={14} />
          </summary>
          <div className="studio-action-list">
            <GraphicsControl />
            {mode === "live" && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    turn("work");
                    closeActions();
                  }}
                >
                  Project view
                </button>
                <button
                  type="button"
                  onClick={() => {
                    turn("stack");
                    closeActions();
                  }}
                >
                  Technology view
                </button>
              </>
            )}
            {monitorLinks.map(({ view, title }) => (
              <a key={view} href={"#" + view} onClick={closeActions}>
                {title}
              </a>
            ))}
            {mode === "live" && (
              <>
                <button type="button" onClick={() => turn("left")}>
                  View from left
                </button>
                <button type="button" onClick={() => turn("right")}>
                  View from right
                </button>
                <button type="button" aria-pressed={lamp} onClick={changeLamp}>
                  Desk lamp
                </button>
                <button type="button" aria-pressed={tower} onClick={changeTower}>
                  Tower lighting
                </button>
                <button type="button" aria-pressed={typing} onClick={changeTyping}>
                  Keyboard activity
                </button>
              </>
            )}
          </div>
        </details>
      </div>
    </div>
  );
}
