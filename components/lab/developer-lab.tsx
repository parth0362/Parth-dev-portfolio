"use client";

import dynamic from "next/dynamic";
import {
  Activity,
  ArrowRight,
  Braces,
  CalendarCheck,
  Check,
  Database,
  Globe,
  RotateCcw,
  Server,
  Terminal,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { SceneBoundary, supportsWebGL } from "../webgl";
import { openTerminal } from "../portfolio-tools";
import { useGraphics } from "../graphics";
import type { ApiStage } from "./api-packet-scene";

const ApiPacketScene = dynamic(() => import("./api-packet-scene"), { ssr: false });
const packetLegDuration = 720;

type DemoKey = "api" | "booking" | null;

const apiActions = [
  {
    id: "patients",
    label: "Get patients",
    method: "GET",
    endpoint: "/api/demo/patients",
    status: 200,
    color: "#7ee0ce",
    response: {
      ok: true,
      sample: true,
      count: 2,
      patients: [
        { id: "PT-101", name: "Aarav Shah", visit: "Follow-up", status: "Active" },
        { id: "PT-102", name: "Meera Nair", visit: "General Checkup", status: "Scheduled" },
      ],
    },
  },
  {
    id: "book",
    label: "Create booking",
    method: "POST",
    endpoint: "/api/demo/appointments",
    status: 201,
    color: "#f0c482",
    response: {
      ok: true,
      sample: true,
      appointment: {
        id: "APT-408",
        patient: "Maya Patel",
        slot: "10:30 AM",
        state: "Requested",
      },
    },
  },
  {
    id: "slots",
    label: "Check slots",
    method: "GET",
    endpoint: "/api/demo/slots",
    status: 200,
    color: "#9bd2f2",
    response: {
      ok: true,
      sample: true,
      available: ["09:30 AM", "10:30 AM", "11:15 AM", "04:00 PM"],
    },
  },
  {
    id: "cancel",
    label: "Cancel visit",
    method: "DELETE",
    endpoint: "/api/demo/appointments/104",
    status: 200,
    color: "#e99e9e",
    response: {
      ok: true,
      sample: true,
      id: "APT-104",
      state: "Cancelled",
      refundEligible: true,
    },
  },
] as const;

const stageLabels: Record<ApiStage, string> = {
  idle: "Choose an action to send a sample request.",
  "to-server": "Browser → Server · Sending request…",
  "to-db": "Server → Database · Querying sample store…",
  "from-db": "Database → Server · Returning records…",
  "to-browser": "Server → Browser · Delivering JSON…",
  done: "Complete · Sample JSON response received.",
};

function JsonPreview({ value }: { value: unknown }) {
  const json = JSON.stringify(value, null, 2) ?? "null";
  const token = /("(?:[^"\\]|\\.)*")(\s*:)?|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|(true|false|null)/g;
  const parts = [];
  let offset = 0;
  for (const match of json.matchAll(token)) {
    const position = match.index;
    const [, str, colon, num] = match;
    parts.push(json.slice(offset, position));
    const kind = colon ? "key" : str ? "string" : num ? "number" : "literal";
    parts.push(
      <span className={`json-${kind}`} key={position}>
        {str ?? match[0]}
      </span>,
    );
    if (colon) parts.push(colon);
    offset = position + match[0].length;
  }
  parts.push(json.slice(offset));
  return <>{parts}</>;
}

const bookingStages = [
  {
    key: "Requested",
    title: "Requested",
    summary: "Patient submitted a visit request online.",
    cta: "Confirm appointment",
    note: "Awaiting reception confirmation.",
  },
  {
    key: "Confirmed",
    title: "Confirmed",
    summary: "Slot locked and confirmation sent to patient.",
    cta: "Start consultation",
    note: "Token #A-14 assigned · Dr. R. Mehta",
  },
  {
    key: "Consultation",
    title: "Consultation",
    summary: "Doctor is reviewing symptoms and notes.",
    cta: "Move to billing",
    note: "In Room 03 · General Checkup",
  },
  {
    key: "Billing",
    title: "Billing",
    summary: "Invoice generated for consultation & care.",
    cta: "Mark as done",
    note: "Sample invoice · ₹650 (demo only)",
  },
  {
    key: "Done",
    title: "Done",
    summary: "Visit completed and summary recorded.",
    cta: null,
    note: "Appointment closed · Ready to reset",
  },
] as const;

export function DeveloperLab() {
  const [openDemo, setOpenDemo] = useState<DemoKey>("api");
  const panelRef = useRef<HTMLDivElement>(null);

  function launch(demo: Exclude<DemoKey, null>) {
    setOpenDemo(demo);
    requestAnimationFrame(() => {
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      panelRef.current?.scrollIntoView({
        behavior: reduced ? "instant" : "smooth",
        block: "nearest",
      });
    });
  }

  return (
    <section
      className="developer-lab live-demos"
      id="lab"
      data-light="lab"
      aria-labelledby="lab-title"
    >
      <div className="shell-wide">
        <header className="lab-heading" data-reveal>
          <div>
            <p className="eyebrow">Interactive demos</p>
            <h2 id="lab-title">
              Live <em>Demos.</em>
            </h2>
          </div>
          <p>
            Explore two simplified interactive flows built with sample data, or launch the terminal.
          </p>
          <button
            className="button button-outline lab-terminal"
            type="button"
            onClick={(event) => openTerminal(event.currentTarget)}
          >
            <Terminal size={16} aria-hidden="true" /> Open Developer Terminal
          </button>
        </header>

        <div className="demos-cards" data-reveal>
          <article className="demo-card" data-active={openDemo === "api"}>
            <div className="demo-card-icon">
              <Braces size={26} aria-hidden="true" />
            </div>
            <h3>Try an API</h3>
            <p>
              Pick an action and watch an animated 3D packet travel from browser to server to
              database.
            </p>
            <button
              type="button"
              className={`button ${openDemo === "api" ? "button-primary" : "button-outline"}`}
              aria-expanded={openDemo === "api"}
              onClick={() => launch("api")}
            >
              Try it <ArrowRight size={17} aria-hidden="true" />
            </button>
          </article>

          <article className="demo-card" data-active={openDemo === "booking"}>
            <div className="demo-card-icon">
              <CalendarCheck size={26} aria-hidden="true" />
            </div>
            <h3>Book an Appointment</h3>
            <p>Step through a sample clinic flow from initial request through billing to done.</p>
            <button
              type="button"
              className={`button ${openDemo === "booking" ? "button-primary" : "button-outline"}`}
              aria-expanded={openDemo === "booking"}
              onClick={() => launch("booking")}
            >
              Try it <ArrowRight size={17} aria-hidden="true" />
            </button>
          </article>
        </div>

        <div ref={panelRef} className="demo-stage-wrapper">
          {openDemo && (
            <div
              className="demo-stage"
              role="region"
              aria-label={openDemo === "api" ? "Try an API demo" : "Book an Appointment demo"}
            >
              <div className="demo-stage-head">
                <div>
                  <p className="eyebrow">Sample data only</p>
                  <h3>{openDemo === "api" ? "Try an API" : "Book an Appointment"}</h3>
                </div>
                <button
                  type="button"
                  className="demo-close"
                  aria-label="Close demo"
                  onClick={() => setOpenDemo(null)}
                >
                  <X size={18} aria-hidden="true" /> Close
                </button>
              </div>
              {openDemo === "api" ? <TryApiDemo /> : <BookingDemo />}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function TryApiDemo() {
  const [selected, setSelected] = useState<(typeof apiActions)[number]>(apiActions[0]);
  const [stage, setStage] = useState<ApiStage>("idle");
  const [responseVisible, setResponseVisible] = useState(false);
  const [webglState, setWebglState] = useState<"pending" | "live" | "fallback">("pending");
  const [nearby, setNearby] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const stageRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const { tier } = useGraphics();
  const fallBack = useCallback(() => setWebglState("fallback"), []);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(motion.matches);
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    let intersecting = false;
    const sync = () => setVisible(intersecting && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      intersecting = entry.isIntersecting;
      sync();
    });
    const proximity = new IntersectionObserver(([entry]) => setNearby(entry.isIntersecting), {
      rootMargin: "160px",
    });
    document.addEventListener("visibilitychange", sync);
    proximity.observe(node);
    observer.observe(node);
    return () => {
      proximity.disconnect();
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      timers.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const canRender = nearby && tier !== "low" && !reducedMotion;
  useEffect(() => {
    if (!canRender || webglState !== "pending") return;
    const frame = requestAnimationFrame(() => {
      setWebglState(supportsWebGL() ? "live" : "fallback");
    });
    return () => cancelAnimationFrame(frame);
  }, [canRender, webglState]);

  function runAction(action: (typeof apiActions)[number]) {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setSelected(action);
    setResponseVisible(false);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setStage("done");
      setResponseVisible(true);
      return;
    }
    setStage("to-server");
    timers.current.push(
      window.setTimeout(() => setStage("to-db"), packetLegDuration),
      window.setTimeout(() => setStage("from-db"), packetLegDuration * 2),
      window.setTimeout(() => setStage("to-browser"), packetLegDuration * 3),
      window.setTimeout(() => {
        setStage("done");
        setResponseVisible(true);
      }, packetLegDuration * 4),
    );
  }

  const busy = stage !== "idle" && stage !== "done";

  return (
    <div className="api-demo">
      <div className="api-demo-actions" role="group" aria-label="API actions">
        {apiActions.map((action) => (
          <button
            key={action.id}
            type="button"
            className="api-action-btn"
            aria-pressed={selected.id === action.id}
            disabled={busy}
            onClick={() => runAction(action)}
          >
            <span className="api-method mono" style={{ color: action.color }}>
              {action.method}
            </span>
            <strong>{action.label}</strong>
          </button>
        ))}
      </div>

      <div className="api-visual-stage" ref={stageRef} data-stage={stage}>
        {webglState === "live" && canRender ? (
          <SceneBoundary onFailure={fallBack}>
            <ApiPacketScene
              stage={stage}
              legDuration={packetLegDuration}
              methodColor={selected.color}
              visible={visible}
              rich={tier === "high"}
              onFailure={fallBack}
            />
          </SceneBoundary>
        ) : (
          <div className="api-fallback-pipeline" data-stage={stage}>
            <div
              className="api-node"
              data-active={stage === "to-server" || stage === "to-browser" || stage === "done"}
            >
              <Globe size={22} aria-hidden="true" />
              <span className="mono">Browser</span>
            </div>
            <div className="api-pipe">
              <span className="api-dot" style={{ background: selected.color }} />
            </div>
            <div
              className="api-node"
              data-active={stage === "to-server" || stage === "to-db" || stage === "from-db"}
            >
              <Server size={22} aria-hidden="true" />
              <span className="mono">Server</span>
            </div>
            <div className="api-pipe">
              <span className="api-dot api-dot-db" style={{ background: selected.color }} />
            </div>
            <div className="api-node" data-active={stage === "to-db" || stage === "from-db"}>
              <Database size={22} aria-hidden="true" />
              <span className="mono">Database</span>
            </div>
          </div>
        )}
      </div>

      <div className="api-demo-status mono" aria-live="polite">
        <Activity size={15} aria-hidden="true" />
        <span>{stageLabels[stage]}</span>
      </div>

      <div className="response-window api-response-box" aria-live="polite">
        <p data-http-status={responseVisible ? selected.status : undefined}>
          <span className="mono">
            {selected.method} {selected.endpoint}
          </span>
          {responseVisible && <span className="api-status-pill mono">HTTP {selected.status}</span>}
        </p>
        <pre>
          {responseVisible ? (
            <JsonPreview value={selected.response} />
          ) : busy ? (
            "Waiting for packet round-trip…"
          ) : (
            "Pick an action above to animate the request and inspect the sample JSON response."
          )}
        </pre>
      </div>
    </div>
  );
}

function BookingDemo() {
  const [step, setStep] = useState(0);
  const [log, setLog] = useState<Array<{ stage: string; time: string }>>([
    { stage: "Requested", time: "10:00 AM" },
  ]);

  const current = bookingStages[step];
  const progressPct = (step / (bookingStages.length - 1)) * 100;

  function stamp(index: number) {
    return ["10:00 AM", "10:04 AM", "10:30 AM", "10:48 AM", "10:52 AM"][index] ?? "10:55 AM";
  }

  function advance(nextIndex: number) {
    const clamped = Math.max(0, Math.min(bookingStages.length - 1, nextIndex));
    setStep(clamped);
    setLog((prev) => {
      if (clamped === 0) return [{ stage: "Requested", time: "10:00 AM" }];
      const exists = prev.some((item) => item.stage === bookingStages[clamped].key);
      if (exists) return prev;
      return [...prev, { stage: bookingStages[clamped].key, time: stamp(clamped) }];
    });
  }

  function reset() {
    setStep(0);
    setLog([{ stage: "Requested", time: "10:00 AM" }]);
  }

  return (
    <div className="booking-demo">
      <div
        className="booking-summary"
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse") return;
          const card = event.currentTarget;
          const bounds = card.getBoundingClientRect();
          card.style.setProperty(
            "--pass-x",
            (0.5 - (event.clientY - bounds.top) / bounds.height) * 5 + "deg",
          );
          card.style.setProperty(
            "--pass-y",
            ((event.clientX - bounds.left) / bounds.width - 0.5) * 6 + "deg",
          );
        }}
        onPointerLeave={({ currentTarget }) => {
          currentTarget.style.removeProperty("--pass-x");
          currentTarget.style.removeProperty("--pass-y");
        }}
      >
        <div>
          <span className="eyebrow">Clinic Pass / Token #A-14</span>
          <h4>Maya Patel · General Checkup</h4>
          <p className="mono">Dr. R. Mehta · Tue, 10:30 AM</p>
        </div>
        <span
          key={step}
          className="booking-badge mono"
          data-done={step === bookingStages.length - 1}
        >
          {current.key}
        </span>
      </div>

      <div className="booking-stepper" role="list" aria-label="Appointment flow stages">
        <div className="booking-track" aria-hidden="true">
          <span className="booking-fill" style={{ width: `${progressPct}%` }} />
        </div>
        {bookingStages.map((item, idx) => {
          const done = idx < step;
          const active = idx === step;
          return (
            <button
              key={item.key}
              type="button"
              role="listitem"
              className="booking-node"
              data-done={done}
              data-active={active}
              aria-current={active ? "step" : undefined}
              onClick={() => advance(idx)}
            >
              <span className="booking-circle" aria-hidden="true">
                {done ? <Check size={14} /> : idx + 1}
              </span>
              <span className="booking-label">{item.title}</span>
            </button>
          );
        })}
      </div>

      <div className="booking-panel" aria-live="polite">
        <div>
          <strong className="booking-stage-title">{current.title}</strong>
          <p>{current.summary}</p>
          <span className="mono booking-note">{current.note}</span>
        </div>
        <div className="booking-actions">
          {current.cta && (
            <button
              type="button"
              className="button button-primary"
              onClick={() => advance(step + 1)}
            >
              {current.cta} <ArrowRight size={16} aria-hidden="true" />
            </button>
          )}
          <button type="button" className="button button-outline" onClick={reset}>
            <RotateCcw size={15} aria-hidden="true" /> Reset flow
          </button>
        </div>
      </div>

      <ol className="booking-log mono" aria-label="Flow history">
        {log.map((entry, idx) => (
          <li key={`${entry.stage}-${idx}`}>
            <span>{entry.time}</span>
            <strong>{entry.stage}</strong>
          </li>
        ))}
      </ol>
    </div>
  );
}
