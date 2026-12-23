"use client";

import dynamic from "next/dynamic";
import { ArrowUpRight, ChevronDown, Expand, Mouse, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { openTerminal } from "@/components/portfolio-tools";
import { type PreviewProject, StudioProjectPreview } from "@/components/project-preview";
import { ThemeControl } from "@/components/theme-control";
import { useTheme } from "@/components/theme";
import { lightingNames, lightingPresets, themeLighting, type LightingPreset } from "@/lib/studio";
import { Monogram } from "@/components/brand";
import { GraphicsControl, useGraphics } from "@/components/graphics";
import { SceneBoundary, supportsWebGL } from "@/components/webgl";
import type { MonitorView } from "./textures";
import type { CameraView } from "./canvas";
import type { StudioHover } from "./set";

const Canvas = dynamic(() => import("./canvas"), { ssr: false });
const monitorLinks: { view: MonitorView; title: string }[] = [
  { view: "work", title: "Projects" },
  { view: "stack", title: "Technology stack" },
  { view: "about", title: "About me" },
];

export function Studio({ previews }: { previews: PreviewProject[] }) {
  const shell = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const explore = useRef<HTMLButtonElement>(null);
  const exit = useRef<HTMLButtonElement>(null);
  const projectsPanel = useRef<HTMLHeadingElement>(null);
  const origin = useRef<{ top: number; focus: HTMLElement | null } | null>(null);
  const title = useId();
  const [immersive, setImmersive] = useState(false);
  const [exhibit, setExhibit] = useState<MonitorView | null>(null);
  const [lighting, setLighting] = useState<LightingPreset | "theme">("theme");
  const { resolved } = useTheme();
  const preset = lighting === "theme" ? themeLighting[resolved] : lighting;
  const display = useRef<HTMLDivElement>(null);
  const actionsMenu = useRef<HTMLDetailsElement>(null);
  const monitorTimer = useRef<number | undefined>(undefined);
  const [mode, setMode] = useState<"pending" | "loading" | "live" | "fallback">("pending");
  const { tier: quality, preference: graphics } = useGraphics();
  const [reducedMotion, setReducedMotion] = useState(false);
  const [intro, setIntro] = useState(false);
  const [skip, setSkip] = useState(0);
  const [visible, setVisible] = useState(true);
  const [cameraMode, setCameraMode] = useState<"auto" | "manual">("auto");
  const [chapter, setChapter] = useState(0);
  const [lamp, setLamp] = useState(true);
  const [tower, setTower] = useState(true);
  const [typing, setTyping] = useState(false);
  const [hover, setHover] = useState<{ hint: string; target: StudioHover }>();
  const [focusedMonitor, setFocusedMonitor] = useState<MonitorView>();
  const hint = hover?.hint;
  const monitorFocus = (view: MonitorView) => ({
    onFocus: () => setFocusedMonitor(view),
    onBlur: () => setFocusedMonitor((current) => (current === view ? undefined : current)),
  });
  const updateHint = useCallback((message: string, target: StudioHover) => {
    setHover((previous) =>
      message ? { hint: message, target } : previous?.target === target ? undefined : previous,
    );
  }, []);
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

  const enter = useCallback(
    (showLighting = false) => {
      const frame = dialog.current;
      if (!frame) return;
      if (!frame.matches(":modal")) {
        const active = document.activeElement;
        origin.current = {
          top: scrollY,
          focus:
            active instanceof HTMLElement &&
            active !== document.body &&
            !active.closest("dialog:not(.studio-shell)")
              ? active
              : explore.current,
        };
        shell.current?.style.setProperty("--studio-reserved", `${frame.offsetHeight}px`);
        frame.close();
        frame.showModal();
        setImmersive(true);
        endIntro();
        clearTimeout(monitorTimer.current);
        setCommand((previous) => ({ id: previous.id + 1, view: "reset" }));
      }
      if (showLighting && actionsMenu.current) actionsMenu.current.open = true;
    },
    [endIntro],
  );

  function leave() {
    const frame = dialog.current;
    const original = origin.current;
    if (!frame || !original) return;
    origin.current = null;
    frame.close();
    frame.show();
    shell.current?.style.removeProperty("--studio-reserved");
    setImmersive(false);
    setExhibit(null);
    if (actionsMenu.current) actionsMenu.current.open = false;
    requestAnimationFrame(() => {
      if (dialog.current?.matches(":modal")) return;
      window.scrollTo({ top: original.top, behavior: "instant" });
      if (!document.querySelector("dialog:modal")) {
        original.focus?.focus({ preventScroll: true });
      }
    });
  }

  useEffect(() => {
    const launch = (event: Event) => enter((event as CustomEvent<string>).detail === "lighting");
    window.addEventListener("portfolio:studio", launch);
    const initial = requestAnimationFrame(() => {
      const hash = location.hash;
      if (hash === "#explore-studio" || hash === "#studio-lighting") {
        history.replaceState(history.state, "", location.pathname + location.search);
        enter(hash === "#studio-lighting");
      }
    });
    return () => {
      cancelAnimationFrame(initial);
      window.removeEventListener("portfolio:studio", launch);
    };
  }, [enter]);

  useEffect(() => {
    if (immersive) exit.current?.focus({ preventScroll: true });
  }, [immersive]);

  useEffect(() => {
    if (immersive && exhibit) projectsPanel.current?.focus();
  }, [immersive, exhibit]);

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
      if (immersive) {
        setExhibit(view);
        return;
      }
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
    [immersive, reducedMotion],
  );

  const closeActions = () => {
    if (actionsMenu.current) actionsMenu.current.open = false;
  };
  const turn = (view: CameraView | "auto") => {
    clearTimeout(monitorTimer.current);
    endIntro();
    setHover(undefined);
    setCommand((previous) => ({ id: previous.id + 1, view }));
  };

  function launchTerminal() {
    const opener = immersive ? origin.current?.focus : document.activeElement;
    if (immersive) leave();
    openTerminal(opener instanceof HTMLElement ? opener : explore.current);
  }

  return (
    <div
      className="studio"
      ref={shell}
      data-mode={mode}
      data-quality={quality}
      data-camera={cameraMode}
      data-lighting={preset}
    >
      <dialog
        ref={dialog}
        open
        className="studio-shell"
        aria-labelledby={immersive ? title : undefined}
        aria-label={immersive ? undefined : "Developer workspace"}
        onCancel={(event) => {
          event.preventDefault();
          leave();
        }}
      >
        {immersive && (
          <header className="studio-modal-head">
            <h2 id={title}>Explore my studio</h2>
            <ThemeControl />
            <button className="button button-outline" onClick={leave} ref={exit} type="button">
              <X size={19} aria-hidden="true" /> Exit studio
            </button>
          </header>
        )}
        <div className="studio-display" ref={display}>
          <div className="studio-poster" aria-hidden="true" />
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
                  performanceMode={graphics === "performance"}
                  preset={preset}
                  visible={visible}
                  lamp={lamp}
                  tower={tower}
                  typing={typing}
                  immersive={immersive}
                  hovered={hover?.target}
                  focusedMonitor={focusedMonitor}
                  onLamp={changeLamp}
                  onTower={changeTower}
                  onTyping={immersive ? launchTerminal : changeTyping}
                  onMonitor={openMonitor}
                  onHint={updateHint}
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
        <div className="studio-progress" aria-hidden="true">
          <span>
            {cameraMode === "manual"
              ? "Studio exploration"
              : ["Arrival", "The workstation", "Desk and tools", "The displays", "Projects"][
                  chapter
                ]}
          </span>
          <span className="studio-ticks">
            {Array.from({ length: 5 }, (_, i) => (
              <i key={i} data-current={cameraMode === "auto" && i <= chapter} />
            ))}
          </span>
        </div>
        <div className="studio-controls" role="group" aria-label="Workspace controls">
          <button
            className="studio-explore"
            type="button"
            aria-haspopup="dialog"
            ref={explore}
            hidden={immersive}
            onClick={() => enter()}
          >
            <Expand size={17} aria-hidden="true" /> Explore my studio
          </button>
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
              if (event.key === "Escape" && actionsMenu.current?.open) {
                event.preventDefault();
                event.stopPropagation();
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
              <fieldset className="lighting-select" disabled={mode !== "live"}>
                <legend>Environment lighting</legend>
                <label>
                  <span>Studio lighting</span>
                  <select
                    value={lighting}
                    onChange={(event) =>
                      setLighting(event.currentTarget.value as LightingPreset | "theme")
                    }
                  >
                    <option value="theme">Follow theme</option>
                    {lightingPresets.map((option) => (
                      <option key={option} value={option}>
                        {lightingNames[option]}
                      </option>
                    ))}
                  </select>
                </label>
                <p role="status">
                  {mode === "fallback" ? "Live lighting requires WebGL." : lightingNames[preset]}
                </p>
              </fieldset>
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
              {!immersive &&
                monitorLinks.map(({ view, title }) => (
                  <a key={view} href={"#" + view} onClick={closeActions} {...monitorFocus(view)}>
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
        {immersive && (
          <div className="studio-hotspots" role="group" aria-label="Studio objects">
            <button
              type="button"
              aria-pressed={exhibit === "work"}
              {...monitorFocus("work")}
              onClick={() => openMonitor("work")}
            >
              Project monitor
            </button>
            <button
              type="button"
              aria-pressed={exhibit === "stack"}
              {...monitorFocus("stack")}
              onClick={() => openMonitor("stack")}
            >
              Technology monitor
            </button>
            <button
              type="button"
              aria-pressed={exhibit === "about"}
              {...monitorFocus("about")}
              onClick={() => openMonitor("about")}
            >
              Profile monitor
            </button>
            <button
              type="button"
              aria-pressed={lamp}
              onClick={changeLamp}
              disabled={mode !== "live"}
            >
              Lamp
            </button>
            <button
              type="button"
              aria-pressed={tower}
              onClick={changeTower}
              disabled={mode !== "live"}
            >
              Workstation LEDs
            </button>
            <button type="button" onClick={launchTerminal}>
              Developer terminal
            </button>
          </div>
        )}
        {immersive && exhibit && (
          <section className="studio-exhibit" aria-labelledby={title + "-exhibit"}>
            <h3 ref={projectsPanel} tabIndex={-1} id={title + "-exhibit"}>
              {exhibit === "work"
                ? "Projects"
                : exhibit === "stack"
                  ? "Tools of the trade"
                  : "Professional profile"}
            </h3>
            {exhibit === "work" ? (
              <StudioProjectPreview projects={previews} />
            ) : (
              <div className="studio-exhibit-links">
                {(exhibit === "stack"
                  ? [
                      ["#stack", "Technology categories"],
                      ["#lab", "Live Demos"],
                    ]
                  : [
                      ["#experience", "Professional experience"],
                      ["#about", "About me"],
                    ]
                ).map(([href, label]) => (
                  <Link key={href} className="text-link" href={href} onClick={leave}>
                    {label} <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}
      </dialog>
    </div>
  );
}
