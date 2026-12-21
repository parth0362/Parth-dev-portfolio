"use client";

import { useId, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import type { CaseStudy } from "@/lib/case-studies";

export function Workflow({
  flow,
  compact = false,
}: {
  flow: CaseStudy["workflow"];
  compact?: boolean;
}) {
  const [active, setActive] = useState(0);
  const panelId = useId();
  const nodes = useRef<(HTMLButtonElement | null)[]>([]);

  function select(index: number, focus = false) {
    setActive(index);
    if (focus) nodes.current[index]?.focus();
  }

  return (
    <div className={compact ? "workflow workflow-compact" : "workflow"}>
      <p className="workflow-caption">{flow.caption}</p>
      <div className="workflow-path" role="tablist" aria-label={flow.title}>
        {flow.steps.map((step, i) => (
          <button
            type="button"
            key={step.title}
            ref={(node) => {
              nodes.current[i] = node;
            }}
            id={panelId + "-" + i}
            aria-controls={panelId + "-panel"}
            role="tab"
            aria-selected={active === i}
            tabIndex={active === i ? 0 : -1}
            onClick={() => select(i)}
            onKeyDown={(event) => {
              const length = flow.steps.length;
              const destination =
                event.key === "Home"
                  ? 0
                  : event.key === "End"
                    ? length - 1
                    : event.key === "ArrowRight"
                      ? (i + 1) % length
                      : event.key === "ArrowLeft"
                        ? (i + length - 1) % length
                        : null;
              if (destination !== null) {
                event.preventDefault();
                select(destination, true);
              }
            }}
          >
            <span aria-hidden="true">
              <i />
            </span>
            {step.title}
          </button>
        ))}
      </div>
      <div
        className="workflow-detail"
        role="tabpanel"
        tabIndex={0}
        id={panelId + "-panel"}
        aria-labelledby={panelId + "-" + active}
      >
        <ArrowRight size={25} aria-hidden="true" />
        <div key={active}>
          <h3>{flow.steps[active].title}</h3>
          <p>{flow.steps[active].description}</p>
        </div>
      </div>
      <noscript>
        <ol>
          {flow.steps.map(({ title, description }) => (
            <li key={title}>
              <strong>{title}</strong> {description}
            </li>
          ))}
        </ol>
      </noscript>
    </div>
  );
}
