"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  useSyncExternalStore,
} from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Orbit, RotateCcw } from "lucide-react";
import { techGroups } from "@/lib/portfolio";
import { techBadge, techColor, techIcons } from "@/lib/tech-icons";
import { SceneBoundary, supportsWebGL } from "./webgl";
import { useGraphics } from "./graphics";

import {
  relatedTechnologies,
  technologyLocations,
  technologyProjects,
  technologyUse,
} from "@/lib/technology-relationships";
import type { ExplorerMotion } from "./constellation";
import "@/app/technology-explorer.css";

const limit = (value: number, maximum: number) => Math.max(-maximum, Math.min(maximum, value));

const Constellation = dynamic(() => import("./constellation"), { ssr: false });
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function watchMotion(listener: () => void) {
  const query = matchMedia(reducedMotionQuery);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

function TechnologyLogo({ name }: { name: string }) {
  const icon = techIcons[name];
  return icon ? (
    <svg
      aria-hidden="true"
      viewBox="-2 -2 28 28"
      style={
        {
          "--tech-brand": techColor(name),
          "--tech-badge": techBadge(name) ?? undefined,
        } as CSSProperties
      }
    >
      <path fill="currentColor" d={icon.path} />
    </svg>
  ) : (
    <span aria-hidden="true" className="tech-initial">
      {name.slice(0, 2).toUpperCase()}
    </span>
  );
}

export function Stack() {
  const { preference, tier } = useGraphics();
  const [category, setCategory] = useState(0);
  const [selected, setSelected] = useState(0);
  const selectedRef = useRef(0);
  const selectIndex = useCallback((index: number) => {
    selectedRef.current = index;
    setSelected(index);
  }, []);
  const [sceneState, setSceneState] = useState({ enabled: false, visible: false });
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [requested, setRequested] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [links, setLinks] = useState(true);
  const [dragging, setDragging] = useState(false);
  const motion = useRef<ExplorerMotion>({
    x: 0,
    y: 0,
    dragX: 0,
    dragY: 0,
    dragging: false,
    invalidate: null,
  });
  const gesture = useRef<{
    id: number;
    x: number;
    y: number;
    baseX: number;
    baseY: number;
    lastX: number;
    lastY: number;
    velocityX: number;
    velocityY: number;
    time: number;
  } | null>(null);
  const suppressClick = useRef(false);
  const explorer = useRef<HTMLDivElement>(null);
  const engageButton = useRef<HTMLButtonElement>(null);
  const technologyList = useRef<HTMLDivElement>(null);
  const rendererFailed = useRef(false);
  const reduceMotion = useSyncExternalStore(
    watchMotion,
    () => matchMedia(reducedMotionQuery).matches,
    () => false,
  );
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const manuallySet = useRef(false);
  const resumeScroll = useRef<(() => void) | null>(null);
  const latestScrollCategory = useRef(0);
  const currentCategory = useRef(0);
  const [follow, setFollow] = useState(true);

  const keepSelection = useCallback(() => {
    manuallySet.current = true;
    setFollow(false);
  }, []);

  const selectCategory = useCallback(
    (next: number, manual = false) => {
      if (manual) keepSelection();
      if (currentCategory.current === next) return;
      currentCategory.current = next;
      setHovered(null);
      setCategory(next);
      selectIndex(0);
    },
    [keepSelection, selectIndex],
  );

  useEffect(() => {
    const section = track.current;
    const composition = section?.querySelector<HTMLElement>(".stack-composition");
    if (!section || !composition) return;
    const query = matchMedia(
      "(min-width: 1000px) and (min-height: 690px) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    let frame = 0;
    let stickyTop = 0;
    let travel = 0;

    function sync(refreshed = false) {
      if (!section || !travel) return;
      const offset = stickyTop - section.getBoundingClientRect().top;
      const position = Math.max(0, Math.min(1, offset / travel)) * techGroups.length;
      const next = Math.min(techGroups.length - 1, Math.floor(position));
      const previous = latestScrollCategory.current;
      if (
        !refreshed &&
        ((next > previous && position < previous + 1.07) ||
          (next < previous && position > previous - 0.07))
      )
        return;
      latestScrollCategory.current = next;
      if (!manuallySet.current) selectCategory(next);
    }

    const onScroll = () => {
      if (!travel || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        sync();
      });
    };
    const configure = () => {
      if (!query.matches) {
        travel = 0;
        delete section.dataset.scroll;
        return;
      }
      section.dataset.scroll = "enabled";
      stickyTop = Number.parseFloat(getComputedStyle(composition).top);
      travel = Number.parseFloat(getComputedStyle(section).paddingBottom);
      sync(true);
    };
    const observer = new ResizeObserver(onScroll);
    observer.observe(document.body);
    resumeScroll.current = () => sync(true);
    configure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", configure);
    query.addEventListener("change", configure);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", configure);
      query.removeEventListener("change", configure);
      delete section.dataset.scroll;
      resumeScroll.current = null;
    };
  }, [selectCategory]);
  const group = techGroups[category];
  const tools = Object.entries(group.tools);
  const [name, description] = tools[selected];
  const related = relatedTechnologies(name);
  const sceneNames = useMemo(
    () => [
      ...new Set([
        ...Object.keys(techGroups[category].tools),
        ...(links ? relatedTechnologies(Object.keys(techGroups[category].tools)[selected]) : []),
      ]),
    ],
    [category, links, selected],
  );
  const project = technologyProjects[name];
  const fail = useCallback(() => {
    rendererFailed.current = true;
    setUnavailable(true);
    setEngaged(false);
    setReady(false);
    setSceneState({ enabled: false, visible: false });
  }, []);
  const onReady = useCallback(() => setReady(true), []);
  const onInvalidate = useCallback((update: (() => void) | null) => {
    motion.current.invalidate = update;
  }, []);

  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const desktop = window.matchMedia("(min-width: 1000px) and (pointer: fine)");
    let disabled = false;
    let intersecting = false;
    let release = 0;
    const updateVisibility = () => {
      const visible = intersecting && !document.hidden;
      clearTimeout(release);
      setSceneState((state) => ({ enabled: state.enabled || visible, visible }));
      if (!visible)
        release = window.setTimeout(() => {
          setReady(false);
          setSceneState({ enabled: false, visible: false });
        }, 2500);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if ((!desktop.matches && !requested) || disabled || rendererFailed.current) return;
        if (entry.isIntersecting && !supportsWebGL()) {
          disabled = true;
          fail();
          return;
        }
        intersecting = entry.isIntersecting;
        updateVisibility();
      },
      { rootMargin: "100px" },
    );
    const update = () => {
      observer.unobserve(node);
      intersecting = false;
      if ((desktop.matches || requested) && preference !== "performance" && !rendererFailed.current)
        observer.observe(node);
      else {
        setReady(false);
        setSceneState({ enabled: false, visible: false });
      }
    };
    update();
    desktop.addEventListener("change", update);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      clearTimeout(release);
      document.removeEventListener("visibilitychange", updateVisibility);
      observer.disconnect();
      desktop.removeEventListener("change", update);
    };
  }, [fail, preference, requested]);

  const selectTechnology = useCallback(
    (tool: string) => {
      const location = technologyLocations.get(tool);
      if (!location) return;
      selectCategory(location.category, true);
      selectIndex(location.index);
      setHovered(null);
    },
    [selectCategory, selectIndex],
  );

  const leaveExplorer = useCallback(() => {
    setEngaged(false);
    setHovered(null);
  }, []);

  useEffect(() => {
    if (!engaged) return;
    const onOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !explorer.current?.contains(event.target))
        leaveExplorer();
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || document.querySelector("dialog:modal")) return;
      leaveExplorer();
      if (event.target instanceof Node && explorer.current?.contains(event.target))
        engageButton.current?.focus({ preventScroll: true });
    };
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, [engaged, leaveExplorer]);

  useEffect(() => {
    const node = stage.current;
    if (!engaged || !ready || preference === "performance" || !node) return;
    let amount = 0;
    let quiet = 0;
    let locked = false;
    const count = Object.keys(techGroups[category].tools).length;
    const wheel = (event: WheelEvent) => {
      if (
        event.ctrlKey ||
        event.metaKey ||
        !event.deltaY ||
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
      )
        return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? node.clientHeight : 1;
      const input = event.deltaY * unit;
      const direction = Math.sign(input);
      const next = selectedRef.current + direction;
      clearTimeout(quiet);
      quiet = window.setTimeout(() => {
        amount = 0;
        locked = false;
      }, 210);
      if (!locked && (next < 0 || next >= count)) {
        amount = 0;
        return;
      }
      if (event.cancelable) event.preventDefault();
      if (locked) return;
      if (Math.sign(amount) !== direction) amount = 0;
      amount += input;
      if (Math.abs(amount) < 48) return;
      locked = true;
      amount = 0;
      selectIndex(next);
      setHovered(null);
    };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => {
      clearTimeout(quiet);
      node.removeEventListener("wheel", wheel);
    };
    // Keeping the listener for an entire gesture prevents momentum from selecting again.
  }, [category, engaged, preference, ready, selectIndex]);

  function resetView() {
    Object.assign(motion.current, { x: 0, y: 0, dragX: 0, dragY: 0 });
    motion.current.invalidate?.();
  }

  function movePointer(event: ReactPointerEvent<HTMLDivElement>) {
    const state = motion.current;
    const start = gesture.current;
    if (event.pointerType === "mouse" && !reduceMotion) {
      const bounds = event.currentTarget.getBoundingClientRect();
      state.x = limit(((event.clientX - bounds.left) / bounds.width) * 2 - 1, 1);
      state.y = limit(((event.clientY - bounds.top) / bounds.height) * 2 - 1, 1);
    }
    if (start && start.id === event.pointerId) {
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      const intentional =
        event.pointerType === "touch"
          ? Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy) * 1.2
          : Math.hypot(dx, dy) > 6;
      if (!state.dragging && intentional) {
        // Keep the current constellation while the pointer takes control of the view.
        keepSelection();
        state.dragging = suppressClick.current = true;
        setDragging(true);
        setHovered(null);
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      if (state.dragging) {
        const elapsed = Math.max(event.timeStamp - start.time, 8);
        start.velocityX = limit((event.clientY - start.lastY) / elapsed, 1.8);
        start.velocityY = limit((event.clientX - start.lastX) / elapsed, 1.8);
        start.lastX = event.clientX;
        start.lastY = event.clientY;
        start.time = event.timeStamp;
        state.dragX = limit(start.baseX + dy * 0.006, 0.85);
        state.dragY = limit(start.baseY + dx * 0.008, Math.PI);
      }
    }
    state.invalidate?.();
  }

  function endPointer(event: ReactPointerEvent<HTMLDivElement>, coast = false) {
    const start = gesture.current;
    if (!start || event.pointerId !== start.id) return;
    gesture.current = null;
    const state = motion.current;
    if (!state.dragging) return;
    state.dragging = false;
    setDragging(false);
    if (coast && !reduceMotion && event.timeStamp - start.time < 95) {
      state.dragX = limit(state.dragX + start.velocityX * 0.12, 0.85);
      state.dragY = limit(state.dragY + start.velocityY * 0.18, Math.PI);
    }
    state.invalidate?.();
  }

  const active = engaged && preference !== "performance" && !unavailable;
  const sceneReady = ready && preference !== "performance";

  return (
    <div className="stack-track" ref={track}>
      <div className="stack-pin-range">
        <div className="stack-composition shell-wide" data-category={group.name}>
          <div
            className="technology-explorer"
            ref={explorer}
            data-engaged={active}
            onKeyDown={(event) => {
              if (!active || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
              const next = selected + (event.key === "ArrowLeft" ? -1 : 1);
              if (next < 0 || next >= tools.length) return;
              event.preventDefault();
              selectIndex(next);
              setHovered(null);
            }}
          >
            <div
              className="stack-stage"
              ref={stage}
              data-renderer={sceneReady ? "webgl" : "preview"}
              data-dragging={dragging}
              data-cursor={
                hovered ? "technology" : active ? "grab" : sceneReady ? "studio" : undefined
              }
              data-drag-cursor={sceneReady ? "" : undefined}
              onPointerMove={movePointer}
              onPointerLeave={() => {
                Object.assign(motion.current, { x: 0, y: 0 });
                if (!motion.current.dragging) gesture.current = null;
                setHovered(null);
                motion.current.invalidate?.();
              }}
              onPointerDown={(event) => {
                if (
                  !sceneReady ||
                  !event.isPrimary ||
                  event.button !== 0 ||
                  (event.pointerType === "touch" && !active)
                )
                  return;
                suppressClick.current = false;
                gesture.current = {
                  id: event.pointerId,
                  x: event.clientX,
                  y: event.clientY,
                  baseX: motion.current.dragX,
                  baseY: motion.current.dragY,
                  lastX: event.clientX,
                  lastY: event.clientY,
                  velocityX: 0,
                  velocityY: 0,
                  time: event.timeStamp,
                };
              }}
              onPointerUp={(event) => endPointer(event, true)}
              onPointerCancel={(event) => endPointer(event)}
              onLostPointerCapture={(event) => {
                if (event.target === event.currentTarget) endPointer(event);
              }}
              onClickCapture={(event) => {
                if (!suppressClick.current) return;
                suppressClick.current = false;
                event.stopPropagation();
              }}
            >
              <div className="stack-orbit-preview" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <div className="stack-core-logo" aria-hidden="true">
                <TechnologyLogo name={name} />
              </div>
              {sceneState.enabled && (
                <SceneBoundary onFailure={fail}>
                  <Constellation
                    names={sceneNames}
                    selected={name}
                    hovered={hovered}
                    links={links}
                    motion={motion}
                    onInvalidate={onInvalidate}
                    onHover={setHovered}
                    onSelect={selectTechnology}
                    visible={sceneState.visible}
                    rich={tier === "high"}
                    reduced={Boolean(reduceMotion)}
                    onReady={onReady}
                    onFailure={fail}
                  />
                </SceneBoundary>
              )}
              {sceneReady && (
                <span
                  className="technology-node-label"
                  data-highlighted={Boolean(hovered)}
                  aria-hidden="true"
                >
                  {hovered ?? name}
                </span>
              )}
            </div>
            <div
              className="technology-controls"
              role="group"
              aria-label="Technology explorer controls"
            >
              <div className="technology-control-row">
                {preference !== "performance" && !unavailable && (
                  <button
                    type="button"
                    ref={engageButton}
                    aria-pressed={active}
                    onClick={() => {
                      if (active) leaveExplorer();
                      else {
                        setRequested(true);
                        setEngaged(true);
                        keepSelection();
                      }
                    }}
                  >
                    <Orbit size={16} aria-hidden="true" />{" "}
                    {active ? "Exit exploration" : "Explore in 3D"}
                  </button>
                )}
                {sceneReady && (
                  <button type="button" onClick={resetView}>
                    <RotateCcw size={15} aria-hidden="true" /> Reset view
                  </button>
                )}
                <button
                  type="button"
                  aria-pressed={links}
                  onClick={() => {
                    setLinks(!links);
                    setHovered(null);
                  }}
                >
                  Connections
                </button>
                <button
                  type="button"
                  aria-label="Previous technology"
                  disabled={selected === 0}
                  onClick={() => selectTechnology(tools[selected - 1][0])}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next technology"
                  disabled={selected === tools.length - 1}
                  onClick={() => selectTechnology(tools[selected + 1][0])}
                >
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
              <p className="technology-hint" role="status">
                {active && sceneReady && (
                  <>
                    <span className="technology-wheel-hint">Wheel or arrow keys to browse. </span>
                    Drag to rotate. Escape or tap outside to exit.
                  </>
                )}
                {active && !sceneReady && "Loading the 3D explorer…"}
                {!active && sceneReady && (
                  <>
                    Explore in 3D for rotation and focused browsing.
                    <span className="technology-wheel-hint">
                      {" "}
                      You can also drag the scene directly.
                    </span>
                  </>
                )}
                {!active &&
                  !sceneReady &&
                  (unavailable || preference === "performance") &&
                  "Use the technology list to explore tools and their connections."}
                {!active &&
                  !sceneReady &&
                  !unavailable &&
                  preference !== "performance" &&
                  "Select a technology below, or open the interactive 3D view."}
              </p>
            </div>
          </div>
          <div className="stack-panel">
            <div className="stack-scroll-controls">
              <span className="eyebrow">{group.name}</span>
              <button
                type="button"
                aria-pressed={follow}
                onClick={() => {
                  leaveExplorer();
                  manuallySet.current = false;
                  setFollow(true);
                  resumeScroll.current?.();
                }}
              >
                Follow scroll
              </button>
            </div>
            <div className="stack-categories" role="group" aria-label="Technology categories">
              {techGroups.map((item, index) => (
                <button
                  key={item.name}
                  type="button"
                  aria-pressed={index === category}
                  onClick={() => selectCategory(index, true)}
                >
                  {item.name}
                </button>
              ))}
            </div>
            <div
              className="tech-list"
              ref={technologyList}
              role="group"
              aria-label={group.name + " technologies"}
            >
              {tools.map(([tool], index) => (
                <button
                  key={tool}
                  type="button"
                  aria-pressed={index === selected}
                  data-cursor="technology"
                  onClick={() => selectTechnology(tool)}
                >
                  <TechnologyLogo name={tool} /> <span>{tool}</span>
                </button>
              ))}
            </div>
            <div className="tech-detail" aria-live="polite" aria-atomic="true">
              <div key={name}>
                <p className="eyebrow">{group.name}</p>
                <h3>{name}</h3>
                <p>{description}</p>
                <p className="technology-use">{technologyUse(name)}</p>
              </div>
            </div>
            <div className="stack-combination">
              {project && (
                <a className="text-link technology-project" href={project.href}>
                  {project.label} <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              )}
              {links && related.length > 0 && (
                <>
                  <span>Common pairings</span>
                  <div className="stack-related" role="group" aria-label="Related technologies">
                    {related.map((tool) => (
                      <button
                        type="button"
                        key={tool}
                        aria-label={`Inspect ${tool}`}
                        data-cursor="connection"
                        onClick={(event) => {
                          selectTechnology(tool);
                          if (event.detail === 0)
                            requestAnimationFrame(() =>
                              technologyList.current
                                ?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')
                                ?.focus({ preventScroll: true }),
                            );
                        }}
                      >
                        {tool} <ArrowUpRight size={13} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
