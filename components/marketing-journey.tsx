"use client";

import { ArrowRight, Pause, RotateCcw } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { caseStudies } from "@/lib/case-studies";
import { inquiryFields, JourneyArt, journeyStages } from "./marketing-journey-art";
import "@/app/marketing-journey.css";

const { title, steps } = caseStudies["shreeji-furniture"].workflow;
const reducedQuery = "(prefers-reduced-motion: reduce)";
const verticalQuery = "(max-width: 680px)";

function subscribeMedia(media: string, update: () => void) {
  const query = matchMedia(media);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}

const watchMotion = (update: () => void) => subscribeMedia(reducedQuery, update);
const watchOrientation = (update: () => void) => subscribeMedia(verticalQuery, update);

export function MarketingJourney() {
  const id = useId();
  const [stage, setStage] = useState({ index: 0, previous: 0, revision: 0 });
  const [inquiry, setInquiry] = useState(0);
  const [playing, setPlaying] = useState(false);
  const board = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const intendedScroll = useRef<number | null>(null);
  const replay = useRef(0);
  const reduced = useSyncExternalStore(
    watchMotion,
    () => matchMedia(reducedQuery).matches,
    () => false,
  );
  const vertical = useSyncExternalStore(
    watchOrientation,
    () => matchMedia(verticalQuery).matches,
    () => false,
  );
  const last = journeyStages.length - 1;

  const choose = useCallback((index: number) => {
    setStage((current) =>
      current.index === index
        ? current
        : {
            index,
            previous: current.index,
            revision: current.revision + 1,
          },
    );
  }, []);

  const stop = useCallback(() => {
    clearTimeout(replay.current);
    replay.current = 0;
    setPlaying(false);
  }, []);

  useEffect(() => {
    const node = board.current;
    if (!node) return;
    let frame = 0;
    const interruptReplay = () => {
      if (replay.current) {
        intendedScroll.current = null;
        stop();
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (
        !event.defaultPrevented &&
        ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(event.key)
      )
        interruptReplay();
    };
    const queue = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        // A wheel gesture can still be settling when the replay button is pressed.
        if (replay.current) return;
        if (
          intendedScroll.current !== null &&
          Math.abs(window.scrollY - intendedScroll.current) < 64
        )
          return;
        intendedScroll.current = null;
        const focused = document.activeElement;
        if (reduced || (node.contains(focused) && focused?.matches(":focus-visible"))) return;
        const { top, height } = node.getBoundingClientRect();
        const viewport = window.innerHeight;
        if (top >= viewport || top + height <= 0) return;
        const fraction = (viewport * 0.76 - top) / (height + viewport * 0.33);
        choose(Math.max(0, Math.min(last, Math.floor(fraction * (last + 1)))));
      });
    };
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("wheel", interruptReplay, { passive: true });
    window.addEventListener("touchmove", interruptReplay, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("wheel", interruptReplay);
      window.removeEventListener("touchmove", interruptReplay);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", queue);
    };
  }, [choose, last, reduced, stop]);

  useEffect(() => {
    const node = board.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && replay.current) stop();
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      clearTimeout(replay.current);
    };
  }, [stop]);

  function select(index: number, focus = false) {
    stop();
    intendedScroll.current = window.scrollY;
    choose(index);
    if (focus) tabs.current[index]?.focus({ preventScroll: false });
  }

  function play() {
    if (playing) {
      stop();
      return;
    }
    select(0);
    if (reduced) return;
    setPlaying(true);
    const advance = (next: number) => {
      replay.current = window.setTimeout(() => {
        choose(next);
        if (next === last) stop();
        else advance(next + 1);
      }, 830);
    };
    advance(1);
  }

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (reduced || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty(
      "--tilt-y",
      ((event.clientX - rect.left) / rect.width - 0.5) * 11 + "deg",
    );
    event.currentTarget.style.setProperty(
      "--tilt-x",
      (0.5 - (event.clientY - rect.top) / rect.height) * 9 + "deg",
    );
  }

  const visual = journeyStages[stage.index];
  const current = steps[stage.index];
  const firstSignal = Math.min(stage.index, stage.previous);
  const lastSignal = Math.max(stage.index, stage.previous);
  const forward = stage.index > stage.previous;
  return (
    <div className="marketing-journey">
      <div className="journey-toolbar">
        <p>
          Shreeji Furniture marketing process <span>·</span> Illustrative workflow
        </p>
        <button type="button" className="journey-replay" onClick={play}>
          {playing ? (
            <Pause size={15} aria-hidden="true" />
          ) : (
            <RotateCcw size={15} aria-hidden="true" />
          )}
          {playing ? "Pause replay" : reduced ? "Restart journey" : "Replay journey"}
        </button>
      </div>
      <div
        className="journey-board"
        ref={board}
        data-stage={visual.id}
        style={{ "--detail-row": stage.index * 2 + 2 } as CSSProperties}
      >
        <div
          className="journey-stations"
          role="tablist"
          aria-label={title}
          aria-orientation={vertical ? "vertical" : "horizontal"}
        >
          {journeyStages.map(({ id: station }, index) => (
            <button
              className="journey-station"
              type="button"
              role="tab"
              key={station}
              id={id + "-" + index}
              aria-controls={id + "-detail"}
              aria-labelledby={id + "-label-" + index}
              aria-selected={stage.index === index}
              tabIndex={stage.index === index ? 0 : -1}
              data-passed={index < stage.index}
              data-cursor="connection"
              style={{ "--station-row": 2 * index + 1 } as CSSProperties}
              ref={(node) => {
                tabs.current[index] = node;
              }}
              onClick={() => select(index)}
              onKeyDown={(event) => {
                const destinations: Record<string, number> = {
                  ArrowLeft: (index + last) % (last + 1),
                  ArrowUp: (index + last) % (last + 1),
                  ArrowRight: (index + 1) % (last + 1),
                  ArrowDown: (index + 1) % (last + 1),
                  Home: 0,
                  End: last,
                };
                const next = destinations[event.key];
                if (next === undefined) return;
                event.preventDefault();
                select(next, true);
              }}
            >
              <span className="journey-node" aria-hidden="true" />
              {index >= firstSignal && index < lastSignal && (
                <span
                  key={stage.revision}
                  className="journey-signal"
                  aria-hidden="true"
                  data-direction={forward ? "forward" : "reverse"}
                  style={
                    {
                      "--signal-delay":
                        (forward ? index - firstSignal : lastSignal - index - 1) * 115 + "ms",
                    } as CSSProperties
                  }
                />
              )}
              <JourneyArt stage={station} preview />
              <span className="journey-station-label">
                <span id={id + "-label-" + index}>{steps[index].title}</span>
              </span>
            </button>
          ))}
        </div>
        <div
          id={id + "-detail"}
          className="journey-focus"
          role="tabpanel"
          aria-labelledby={id + "-" + stage.index}
          tabIndex={0}
        >
          <div
            className="journey-focus-art"
            key={visual.id}
            onPointerMove={tilt}
            onPointerLeave={(event) => {
              event.currentTarget.style.removeProperty("--tilt-x");
              event.currentTarget.style.removeProperty("--tilt-y");
            }}
          >
            <JourneyArt stage={visual.id} inquiry={inquiry} />
          </div>
          <div className="journey-focus-copy">
            <p className="eyebrow">{visual.cue}</p>
            <h3>{current.title}</h3>
            <p>{current.description}</p>
            {visual.id === "inquiries" && (
              <div className="journey-inquiry">
                <div role="group" aria-label="Illustrative inquiry fields">
                  {inquiryFields.map(({ label }, index) => (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={inquiry === index}
                      onClick={() => {
                        stop();
                        setInquiry(index);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p role="status">{inquiryFields[inquiry].description}</p>
              </div>
            )}
            {visual.id !== "inquiries" && stage.index < last && (
              <button
                className="journey-next"
                type="button"
                onClick={() => select(stage.index + 1, true)}
              >
                {steps[stage.index + 1].title} <ArrowRight size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
      <noscript>
        <ol>
          {steps.map(({ title, description }) => (
            <li key={title}>
              <strong>{title}</strong> {description}
            </li>
          ))}
        </ol>
      </noscript>
    </div>
  );
}
