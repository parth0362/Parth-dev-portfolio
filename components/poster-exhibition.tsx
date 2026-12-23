"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, Maximize2 } from "lucide-react";
import { useId, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { CreativeImage } from "@/lib/shreeji-creatives";

export function PosterArtwork({
  image,
  sizes,
  eager,
  decorative,
}: {
  image: CreativeImage;
  sizes: string;
  eager?: boolean;
  decorative?: boolean;
}) {
  return (
    <Image
      src={image.src}
      alt={decorative ? "" : image.alt}
      width={image.width}
      height={image.height}
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      draggable={false}
    />
  );
}

export function PosterExhibition({
  images,
  onOpen,
}: {
  images: CreativeImage[];
  onOpen: (image: CreativeImage, button: HTMLElement) => void;
}) {
  const [current, setCurrent] = useState(0);
  const description = useId();
  const stage = useRef<HTMLDivElement>(null);
  const posters = useRef<(HTMLButtonElement | null)[]>([]);
  const gesture = useRef<{ id: number; x: number; y: number; dragging: boolean } | null>(null);
  const suppressClick = useRef(false);
  const count = images.length;
  const image = images[current];

  function select(index: number, focus = false) {
    const next = (index + count) % count;
    setCurrent(next);
    if (focus) posters.current[next]?.focus({ preventScroll: true });
  }

  function release(event: PointerEvent<HTMLDivElement>, commit: boolean) {
    const drag = gesture.current;
    if (drag?.id !== event.pointerId) return;
    gesture.current = null;
    delete event.currentTarget.dataset.dragging;
    event.currentTarget.style.removeProperty("--poster-drag");
    const dx = event.clientX - drag.x;
    if (drag.dragging && commit && Math.abs(dx) > 42) select(current + (dx < 0 ? 1 : -1));
  }

  function resetTilt(element: HTMLDivElement) {
    element.style.removeProperty("--poster-tilt-x");
    element.style.removeProperty("--poster-tilt-y");
  }

  return (
    <div
      className="poster-exhibition"
      role="group"
      aria-label="Interactive featured posters"
      onKeyDown={(event) => {
        const next = (
          { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: count - 1 } as Record<
            string,
            number
          >
        )[event.key];
        if (next === undefined) return;
        event.preventDefault();
        select(next, stage.current?.contains(document.activeElement));
      }}
    >
      <div
        className="poster-stage"
        ref={stage}
        data-cursor="drag"
        data-drag-cursor
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          suppressClick.current = false;
          gesture.current = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            dragging: false,
          };
        }}
        onPointerMove={(event) => {
          const drag = gesture.current;
          if (drag?.id !== event.pointerId) {
            const target =
              event.target instanceof Element
                ? event.target.closest('[data-focused="true"]')
                : null;
            if (event.pointerType !== "mouse" || target !== posters.current[current] || !target) {
              resetTilt(event.currentTarget);
              return;
            }
            const rect = target.getBoundingClientRect();
            const x = (event.clientX - rect.left) / rect.width - 0.5;
            const y = (event.clientY - rect.top) / rect.height - 0.5;
            event.currentTarget.style.setProperty("--poster-tilt-x", `${y * -14}deg`);
            event.currentTarget.style.setProperty("--poster-tilt-y", `${x * 17}deg`);
            return;
          }
          const dx = event.clientX - drag.x;
          const dy = event.clientY - drag.y;
          if (!drag.dragging && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.18) {
            drag.dragging = suppressClick.current = true;
            resetTilt(event.currentTarget);
            event.currentTarget.dataset.dragging = "true";
            event.currentTarget.setPointerCapture(event.pointerId);
          }
          if (drag.dragging)
            event.currentTarget.style.setProperty(
              "--poster-drag",
              Math.max(-82, Math.min(82, dx * 0.55)) + "px",
            );
        }}
        onPointerUp={(event) => release(event, true)}
        onPointerCancel={(event) => release(event, false)}
        onLostPointerCapture={(event) => {
          if (event.target === event.currentTarget) release(event, false);
        }}
        onPointerLeave={(event) => {
          resetTilt(event.currentTarget);
          if (!gesture.current?.dragging) gesture.current = null;
        }}
      >
        {images.map((item, index) => {
          const radius = Math.floor(count / 2);
          const offset = ((index - current + count + radius) % count) - radius;
          const focused = offset === 0;
          return (
            <button
              key={item.src}
              ref={(node) => {
                posters.current[index] = node;
              }}
              className="poster-exhibit"
              type="button"
              tabIndex={focused ? 0 : -1}
              data-focused={focused}
              data-distance={Math.abs(offset)}
              data-cursor={focused ? "poster" : "studio"}
              aria-describedby={focused ? description : undefined}
              aria-label={
                focused ? `View ${item.title} in the full collection` : `Focus ${item.title}`
              }
              style={
                {
                  "--poster-offset": offset,
                  "--poster-distance": Math.abs(offset),
                } as CSSProperties
              }
              onClick={(event) => {
                if (suppressClick.current && event.detail !== 0) return;
                if (focused) onOpen(item, event.currentTarget);
                else select(index);
              }}
            >
              <PosterArtwork
                image={item}
                sizes="(max-width: 620px) 54vw, (max-width: 980px) 36vw, 325px"
              />
              {focused && (
                <span className="creative-enlarge" aria-hidden="true">
                  <Maximize2 size={17} />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="poster-caption">
        <span className="sr-only" id={description}>
          {image.alt}
        </span>
        <div className="poster-caption-copy" aria-live="polite" aria-atomic="true">
          <p className="eyebrow">{image.category}</p>
          <h3>{image.title}</h3>
          <p>{image.provenance}</p>
        </div>
        <div className="poster-caption-controls">
          <span className="creative-count">
            <span className="sr-only">Featured poster </span>
            {current + 1} / {count}
          </span>
          <div className="creative-arrows" role="group" aria-label="Featured poster navigation">
            <button
              type="button"
              aria-label="Previous featured poster"
              onClick={() => select(current - 1)}
            >
              <ArrowLeft size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next featured poster"
              onClick={() => select(current + 1)}
            >
              <ArrowRight size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
