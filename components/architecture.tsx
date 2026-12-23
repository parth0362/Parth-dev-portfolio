"use client";

import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Braces,
  Cable,
  Database,
  PanelTop,
  Play,
  RadioTower,
  Waypoints,
} from "lucide-react";
import { SpatialPreview } from "./spatial-preview";

const layers = [
  {
    name: "Interface",
    icon: PanelTop,
    tools: "React, Next.js, Angular",
    detail:
      "Translate complex workflows into readable screens with clear loading, error and success states.",
  },
  {
    name: "Application APIs",
    icon: Waypoints,
    tools: "Node.js, Express, REST",
    detail:
      "Define contracts for requests, validate input and return predictable errors that the interface can handle.",
  },
  {
    name: "Business logic",
    icon: Braces,
    tools: "Validation, rules, workflows",
    detail:
      "Keep decisions such as approvals, permissions and state changes consistent across entry points.",
  },
  {
    name: "Data",
    icon: Database,
    tools: "MongoDB, MySQL",
    detail:
      "Choose storage to match the relationships in the application and the reads and writes it needs to support.",
  },
  {
    name: "Integrations",
    icon: Cable,
    tools: "Tipalti, Whop, SendGrid and cloud storage",
    detail:
      "Connect external systems with explicit statuses and handle delayed responses, failures and repeated events.",
  },
  {
    name: "Delivery",
    icon: RadioTower,
    tools: "Docker, Nginx, PM2",
    detail:
      "Package the application and manage serving, process supervision and repeatable deployment.",
  },
];

const request = [
  { layer: 0, label: "Frontend", detail: "The interface submits a record ID." },
  { layer: 1, label: "Route", detail: "The API routes the request to the record handler." },
  {
    layer: 1,
    label: "Validate",
    detail: "The handler checks the identifier before looking up the record.",
  },
  {
    layer: 2,
    label: "Apply rules",
    detail: "Application logic checks whether the record can be returned.",
  },
  { layer: 3, label: "Read data", detail: "The storage layer looks up the matching record." },
  {
    layer: 0,
    label: "Respond",
    detail: "The API returns JSON and the interface displays the record.",
  },
] as const;

export function Architecture() {
  const [active, setActive] = useState(0);
  const [trace, setTrace] = useState(-1);
  const step = request[trace];
  const selected = step?.layer ?? active;
  const layer = layers[selected];
  const running = trace >= 0 && trace < request.length - 1;
  const previousLayer = request[trace - 1]?.layer;

  useEffect(() => {
    if (!running) return;
    let timer: number | undefined;
    function schedule() {
      window.clearTimeout(timer);
      if (!document.hidden) timer = window.setTimeout(() => setTrace(trace + 1), 840);
    }
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [running, trace]);

  function select(index: number) {
    setTrace(-1);
    setActive(index);
  }

  return (
    <section
      id="architecture"
      data-light="architecture"
      className="architecture-section"
      aria-labelledby="architecture-title"
    >
      <div className="shell-wide">
        <header className="section-heading" data-reveal>
          <div>
            <p className="eyebrow">Engineering approach</p>
            <h2 id="architecture-title">
              From interface
              <br />
              to <em>infrastructure.</em>
            </h2>
          </div>
          <p>
            Follow a request through the core of a conceptual application, or inspect how each layer
            fits into the system.
          </p>
        </header>
        <div className="architecture-workspace">
          <div className="architecture-exhibit">
            <SpatialPreview
              scene="architecture"
              active={selected}
              previousLayer={previousLayer}
              onSelect={select}
            >
              <div className="architecture-schematic" aria-hidden="true">
                <div className="schematic-spine" />
                <div className="schematic-branch" />
                <div className="schematic-base" />
                {layers.map(({ name, icon: Icon }, i) => (
                  <div className="schematic-node" key={name} data-active={i === selected}>
                    <Icon size={19} /> {name}
                  </div>
                ))}
              </div>
            </SpatialPreview>
            <div className="architecture-trace">
              <button
                type="button"
                className="button button-outline"
                disabled={running}
                onClick={() => setTrace(0)}
              >
                <Play size={15} /> {running ? "Tracing request" : "Simulate request"}
              </button>
              <p aria-live="polite">
                {step ? step.detail : "Trace a sample record lookup through the application."}
              </p>
              <ol aria-label="Request stages">
                {request.map(({ label }, i) => (
                  <li
                    key={label}
                    aria-current={trace === i ? "step" : undefined}
                    data-complete={trace > i}
                  >
                    {label}
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <div className="architecture-panel">
            <div className="architecture-controls" role="group" aria-label="Architecture layers">
              {layers.map(({ name, icon: Icon }, i) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={selected === i}
                  onClick={() => select(i)}
                >
                  <Icon size={17} aria-hidden="true" />
                  {name}
                  <ArrowUpRight size={16} aria-hidden="true" />
                </button>
              ))}
            </div>
            <div className="architecture-detail" aria-live={running ? "off" : "polite"}>
              <p className="eyebrow">{layer.tools}</p>
              <h3>{layer.name}</h3>
              <p>{layer.detail}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
