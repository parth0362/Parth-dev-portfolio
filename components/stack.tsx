"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  useSyncExternalStore,
} from "react";
import { ArrowUpRight } from "lucide-react";
import { techGroups } from "@/lib/portfolio";
import { techBadge, techColor, techIcons } from "@/lib/tech-icons";
import { SceneBoundary, supportsWebGL } from "./webgl";
import { useGraphics } from "./graphics";

const combinations: Record<string, string> = {
  Frontend: "React.js · TypeScript · Next.js",
  Backend: "Node.js · Express.js · REST APIs",
  Databases: "Node.js · MySQL for relational data",
  DevOps: "Docker · Nginx · PM2",
  Integrations: "Payments · Webhooks · Background jobs",
};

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
  const [sceneState, setSceneState] = useState({ enabled: false, visible: false });
  const [ready, setReady] = useState(false);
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

  const selectCategory = useCallback((next: number, manual = false) => {
    if (manual) {
      manuallySet.current = true;
      setFollow(false);
    }
    if (currentCategory.current === next) return;
    currentCategory.current = next;
    setCategory(next);
    setSelected(0);
  }, []);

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
  const fail = useCallback(() => {
    rendererFailed.current = true;
    setReady(false);
    setSceneState({ enabled: false, visible: false });
  }, []);
  const onReady = useCallback(() => setReady(true), []);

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
        if (!desktop.matches || disabled || rendererFailed.current) return;
        if (entry.isIntersecting && !supportsWebGL()) {
          disabled = true;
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
      if (desktop.matches && preference !== "performance" && !rendererFailed.current)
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
  }, [preference]);

  return (
    <div className="stack-track" ref={track}>
      <div className="stack-composition shell-wide" data-category={group.name}>
        <div className="stack-stage" ref={stage} data-renderer={ready ? "webgl" : "preview"}>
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
                names={tools.map(([tool]) => tool)}
                selected={selected}
                group={category}
                onSelect={setSelected}
                visible={sceneState.visible}
                rich={tier === "high"}
                reduced={Boolean(reduceMotion)}
                onReady={onReady}
                onFailure={fail}
              />
            </SceneBoundary>
          )}
        </div>
        <div className="stack-panel">
          <div className="stack-scroll-controls">
            <span className="eyebrow">{group.name}</span>
            <button
              type="button"
              aria-pressed={follow}
              onClick={() => {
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
          <div className="tech-list" role="group" aria-label={group.name + " technologies"}>
            {tools.map(([tool], index) => (
              <button
                key={tool}
                type="button"
                aria-pressed={index === selected}
                onClick={() => setSelected(index)}
              >
                <TechnologyLogo name={tool} /> <span>{tool}</span>
              </button>
            ))}
          </div>
          <div className="tech-detail" aria-live="polite">
            <div key={name}>
              <p className="eyebrow">{group.name}</p>
              <h3>{name}</h3>
              <p>{description}</p>
            </div>
            <ArrowUpRight size={22} aria-hidden="true" />
          </div>
          {combinations[group.name] && (
            <div className="stack-combination">
              <p>
                <span>Common pairing</span> {combinations[group.name]}
              </p>
              <div className="stack-related" role="group" aria-label="Related technologies">
                {tools.flatMap(([tool], index) =>
                  combinations[group.name].includes(tool) && tool !== name
                    ? [
                        <button
                          type="button"
                          key={tool}
                          aria-label={`Inspect ${tool}`}
                          onClick={() => setSelected(index)}
                        >
                          {tool} <ArrowUpRight size={13} aria-hidden="true" />
                        </button>,
                      ]
                    : [],
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
