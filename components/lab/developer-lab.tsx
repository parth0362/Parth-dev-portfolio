"use client";

import dynamic from "next/dynamic";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  Braces,
  Check,
  GitPullRequest,
  RotateCcw,
  Send,
  Waves,
} from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { SceneBoundary, supportsWebGL } from "../webgl";
import { openTerminal } from "../portfolio-tools";
import { useGraphics } from "../graphics";
import { heightField, terrainDefaults } from "./height-field";

const Terrain = dynamic(() => import("./terrain"), { ssr: false });

const exhibits = [
  {
    name: "Terrain study",
    technology: "Procedural geometry",
    icon: Waves,
    description:
      "Shape a live surface with two parameters. A height function recalculates the mesh, lighting and contour lines as you work.",
  },
  {
    name: "Request inspector",
    technology: "HTTP & JSON",
    icon: Braces,
    description:
      "Send a real GET request to this portfolio’s demo endpoint. All records are synthetic.",
  },
  {
    name: "Review state machine",
    technology: "Workflow logic",
    icon: GitPullRequest,
    description:
      "Send a draft into review, request changes, or approve it. The available actions change with the state of the asset.",
  },
];

export function DeveloperLab() {
  const [active, setActive] = useState(0);
  const id = useId();
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const exhibit = exhibits[active];
  const navigate = (event: KeyboardEvent, index: number) => {
    const next =
      event.key === "ArrowDown" || event.key === "ArrowRight"
        ? (index + 1) % exhibits.length
        : event.key === "ArrowUp" || event.key === "ArrowLeft"
          ? (index + exhibits.length - 1) % exhibits.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? exhibits.length - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <section className="developer-lab" id="lab" data-light="lab" aria-labelledby="lab-title">
      <div className="shell-wide">
        <header className="lab-heading" data-reveal>
          <div>
            <p className="eyebrow">Interactive experiments</p>
            <h2 id="lab-title">
              Developer <em>Lab.</em>
            </h2>
          </div>
          <p>
            Three working experiments built for this portfolio, from procedural graphics to
            application logic.
          </p>
          <button
            className="button button-outline lab-terminal"
            type="button"
            onClick={(event) => openTerminal(event.currentTarget)}
          >
            Open Developer Terminal
          </button>
        </header>
        <div className="lab-layout">
          <div
            className="lab-index"
            role="tablist"
            aria-label="Lab experiments"
            aria-orientation="vertical"
          >
            {exhibits.map(({ name, technology, icon: Icon }, index) => (
              <button
                key={name}
                type="button"
                role="tab"
                id={`${id}-tab-${index}`}
                ref={(node) => {
                  tabs.current[index] = node;
                }}
                aria-controls={`${id}-panel`}
                aria-selected={active === index}
                tabIndex={active === index ? 0 : -1}
                onClick={() => setActive(index)}
                onKeyDown={(event) => navigate(event, index)}
              >
                <Icon size={21} />
                <span>
                  <strong>{name}</strong>
                  <small>{technology}</small>
                </span>
                <ArrowDownRight size={17} />
              </button>
            ))}
          </div>
          <div
            className="lab-exhibit"
            id={`${id}-panel`}
            role="tabpanel"
            tabIndex={0}
            aria-labelledby={`${id}-tab-${active}`}
          >
            <div className="lab-exhibit-intro" key={exhibit.name}>
              <h3>{exhibit.name}</h3>
              <p>{exhibit.description}</p>
            </div>
            {active === 0 && <TerrainExperiment />}
            {active === 1 && <RequestExperiment />}
            {active === 2 && <ReviewExperiment />}
          </div>
        </div>
      </div>
    </section>
  );
}

function TerrainExperiment() {
  const ref = useRef<HTMLDivElement>(null);
  const { tier } = useGraphics();
  const [strength, setStrength] = useState<number>(terrainDefaults.height);
  const [frequency, setFrequency] = useState<number>(terrainDefaults.frequency);
  const [wireframe, setWireframe] = useState(false);
  const [capability, setCapability] = useState<"pending" | "live" | "fallback">("pending");
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let intersecting = false;
    const sync = () => setVisible(intersecting && !document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => {
        intersecting = entry.isIntersecting;
        sync();
        if (intersecting)
          setCapability((current) =>
            current === "pending" ? (supportsWebGL() ? "live" : "fallback") : current,
          );
      },
      { rootMargin: "65px" },
    );
    const unavailable = (event: Event) => {
      event.preventDefault();
      setCapability("fallback");
    };
    node.addEventListener("webglcontextlost", unavailable, true);
    document.addEventListener("visibilitychange", sync);
    observer.observe(node);
    return () => {
      observer.disconnect();
      node.removeEventListener("webglcontextlost", unavailable, true);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  const path = Array.from({ length: 61 }, (_, i) => {
    const x = i * 7;
    const y = 80 - heightField((i / 60 - 0.5) * 6.7, 0, frequency) * strength * 52;
    return `${i ? "L" : "M"}${x} ${y.toFixed(1)}`;
  }).join("");
  return (
    <>
      <div className="terrain-stage" ref={ref} data-renderer={capability}>
        {capability === "live" && (
          <SceneBoundary onFailure={() => setCapability("fallback")}>
            <Terrain
              strength={strength}
              frequency={frequency}
              visible={visible}
              wireframe={wireframe}
              lite={tier === "low"}
            />
          </SceneBoundary>
        )}
        {capability !== "live" && (
          <div className="terrain-alternative">
            <svg viewBox="0 0 420 164" aria-hidden="true">
              <path d={path} stroke="currentColor" fill="none" strokeWidth="2" />
            </svg>
            <span>
              {capability === "fallback" ? "2D height profile" : "Procedural height profile"}
            </span>
          </div>
        )}
      </div>
      <div className="terrain-controls">
        <label>
          <span>
            Height <output>{strength.toFixed(2)}</output>
          </span>
          <input
            type="range"
            aria-label="Height"
            min=".08"
            max="1.55"
            step=".01"
            value={strength}
            onChange={(e) => setStrength(Number(e.target.value))}
          />
        </label>
        <label>
          <span>
            Frequency <output>{frequency.toFixed(2)}</output>
          </span>
          <input
            type="range"
            aria-label="Frequency"
            min=".75"
            max="3.85"
            step=".05"
            value={frequency}
            onChange={(e) => setFrequency(Number(e.target.value))}
          />
        </label>
        {capability === "live" && (
          <button
            type="button"
            className="lab-reset"
            aria-pressed={wireframe}
            onClick={() => setWireframe(!wireframe)}
          >
            Wireframe
          </button>
        )}
        <button
          type="button"
          className="lab-reset"
          onClick={() => {
            setStrength(terrainDefaults.height);
            setFrequency(terrainDefaults.frequency);
            setWireframe(false);
          }}
        >
          <RotateCcw size={15} /> Reset terrain
        </button>
      </div>
    </>
  );
}

function JsonPreview({ value }: { value: unknown }) {
  const json = JSON.stringify(value, null, 2) ?? "null";
  const token = /("(?:[^"\\]|\\.)*")(\s*:)?|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|(true|false|null)/g;
  const parts = [];
  let offset = 0;
  for (const match of json.matchAll(token)) {
    const position = match.index;
    const [, string, colon, number] = match;
    parts.push(json.slice(offset, position));
    const kind = colon ? "key" : string ? "string" : number ? "number" : "literal";
    parts.push(
      <span className={`json-${kind}`} key={position}>
        {string ?? match[0]}
      </span>,
    );
    if (colon) parts.push(colon);
    offset = position + match[0].length;
  }
  parts.push(json.slice(offset));
  return <>{parts}</>;
}

function RequestExperiment() {
  const [id, setId] = useState("studio-light");
  const [result, setResult] = useState<{ status: number; body: unknown; duration: number } | null>(
    null,
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const inflight = useRef<AbortController | null>(null);
  useEffect(() => () => inflight.current?.abort(), []);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    inflight.current?.abort();
    const controller = new AbortController();
    inflight.current = controller;
    setPending(true);
    setError("");
    setResult(null);
    const start = performance.now();
    try {
      const query = new URLSearchParams({ id });
      const response = await fetch(`/api/lab/requests?${query}`, { signal: controller.signal });
      const body: unknown = await response.json();
      if (!controller.signal.aborted)
        setResult({
          status: response.status,
          body,
          duration: Math.round(performance.now() - start),
        });
    } catch {
      if (!controller.signal.aborted)
        setError("The demo endpoint could not be reached. Try again.");
    } finally {
      if (!controller.signal.aborted) setPending(false);
    }
  }
  return (
    <div className="request-demo">
      <form onSubmit={send}>
        <p className="request-endpoint">
          <code>/api/lab/requests</code>
        </p>
        <label htmlFor="lab-resource">Resource ID</label>
        <div className="request-bar">
          <span>GET</span>
          <input
            id="lab-resource"
            value={id}
            maxLength={60}
            onChange={(event) => setId(event.target.value)}
            spellCheck={false}
          />
          <button type="submit" disabled={pending}>
            <Send size={16} /> {pending ? "Sending…" : "Send request"}
          </button>
        </div>
        <div className="request-presets" role="group" aria-label="Demo inputs">
          {[
            ["studio-light", "Matching ID"],
            ["unlisted", "Missing ID"],
            ["Studio light", "Invalid ID"],
          ].map(([value, title]) => (
            <button
              type="button"
              key={value}
              aria-pressed={id === value}
              onClick={() => setId(value)}
            >
              {title}
            </button>
          ))}
        </div>
      </form>
      <div className="response-window" aria-live="polite" aria-busy={pending}>
        <p data-http-status={result?.status}>
          <Activity size={16} />{" "}
          <span>{result ? `HTTP ${result.status} · ${result.duration} ms` : "Response"}</span>
        </p>
        <pre>
          {result ? (
            <JsonPreview value={result.body} />
          ) : error ? (
            <span className="response-error">{error}</span>
          ) : pending ? (
            "Waiting for the server…"
          ) : (
            "Send a request to inspect the status and JSON body."
          )}
        </pre>
      </div>
    </div>
  );
}

const workflow = {
  Draft: [{ action: "Submit for review", next: "In review" }],
  "In review": [
    { action: "Request changes", next: "Needs changes" },
    { action: "Approve", next: "Approved" },
  ],
  "Needs changes": [{ action: "Submit revision", next: "In review" }],
  Approved: [{ action: "Deliver", next: "Delivered" }],
  Delivered: [],
} as const;
type Status = keyof typeof workflow;
const milestones = ["Draft", "In review", "Approved", "Delivered"] as const;

function ReviewExperiment() {
  const [history, setHistory] = useState<{ action: string; state: Status }[]>([]);
  const current = history.at(-1)?.state ?? "Draft";
  const position = milestones.indexOf(current === "Needs changes" ? "In review" : current);
  return (
    <div className="review-demo">
      <ol className="review-path" aria-label="Review milestones">
        {milestones.map((step, index) => (
          <li
            key={step}
            aria-current={position === index ? "step" : undefined}
            data-active={position === index}
            data-complete={position > index}
          >
            <i aria-hidden="true">{position > index ? <Check size={14} /> : null}</i>
            <span>{step}</span>
          </li>
        ))}
      </ol>
      <p className="review-loop" data-active={current === "Needs changes"}>
        Request changes → Revise → Return to review
      </p>
      <div className="review-state" aria-live="polite">
        <p>Current state</p>
        <strong key={current}>{current}</strong>
      </div>
      <div className="review-actions">
        {workflow[current].map(({ action, next }) => (
          <button
            key={action}
            type="button"
            onClick={() => setHistory((prev) => [...prev, { action, state: next }])}
          >
            {action}
            <ArrowRight size={15} />
          </button>
        ))}
        <button type="button" className="lab-reset" onClick={() => setHistory([])}>
          <RotateCcw size={15} /> Reset workflow
        </button>
      </div>
      <details className="review-log">
        <summary>Event history ({history.length})</summary>
        <ol>
          <li>Start in Draft</li>
          {history.map(({ action, state }, i) => (
            <li key={i}>
              {action} → {state}
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
