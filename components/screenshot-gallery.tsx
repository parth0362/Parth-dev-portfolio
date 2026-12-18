"use client";

import Image from "next/image";
import { Maximize2, Minus, Plus, X } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import type { Project } from "@/lib/portfolio";

type Capture = NonNullable<Project["screenshot"]>;

// A project currently has one approved source capture. Each detail is a crop of that same image.
const views = [
  { name: "Full screenshot", scale: 1, top: 0 },
  { name: "Header detail", scale: 1.65, top: 0 },
  { name: "Page detail", scale: 1.65, top: 62 },
];

export function ScreenshotGallery({ capture }: { capture: Capture }) {
  const [view, setView] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [opened, setOpened] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const viewer = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const detail = views[view];

  useLayoutEffect(() => {
    const node = viewer.current;
    if (!opened || !node) return;
    node.scrollLeft = (node.scrollWidth - node.clientWidth) / 2;
    node.scrollTop = ((node.scrollHeight - node.clientHeight) * detail.top) / 100;
  }, [opened, detail.top]);

  return (
    <div className="case-gallery">
      <div className="gallery-workspace">
        <button
          ref={opener}
          type="button"
          className="gallery-capture"
          aria-label="Enlarge project screenshot"
          onClick={() => {
            setZoom(detail.scale);
            dialog.current?.showModal();
            setOpened(true);
          }}
        >
          <Image
            src={capture.src}
            alt={capture.alt}
            fill
            sizes="(max-width: 950px) 90vw, 72vw"
            style={{ transform: `scale(${detail.scale})`, transformOrigin: `50% ${detail.top}%` }}
          />
          <span className="gallery-expand" aria-hidden="true">
            <Maximize2 size={18} />
          </span>
        </button>
        <div className="gallery-views" role="group" aria-label="Screenshot views">
          {views.map((item, i) => (
            <button
              type="button"
              key={item.name}
              aria-pressed={view === i}
              onClick={() => setView(i)}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>
      <p className="workflow-caption">
        {capture.caption}. Detail views are crops of the public screenshot.
      </p>
      <dialog
        className="gallery-dialog"
        ref={dialog}
        aria-labelledby="capture-title"
        onClose={() => {
          setOpened(false);
          opener.current?.focus({ preventScroll: true });
        }}
      >
        <div className="gallery-dialog-bar">
          <p id="capture-title">{capture.caption}</p>
          <div role="group" aria-label="Screenshot zoom controls">
            <button
              type="button"
              aria-label="Zoom out"
              disabled={zoom <= 1}
              onClick={() => setZoom(Math.max(1, zoom - 0.25))}
            >
              <Minus size={19} />
            </button>
            <output aria-live="polite">{Math.round(zoom * 100)}%</output>
            <button
              type="button"
              aria-label="Zoom in"
              disabled={zoom >= 3}
              onClick={() => setZoom(Math.min(3, zoom + 0.25))}
            >
              <Plus size={19} />
            </button>
            <button
              type="button"
              aria-label="Close screenshot"
              onClick={() => dialog.current?.close()}
            >
              <X size={21} />
            </button>
          </div>
        </div>
        <div
          className="gallery-dialog-image"
          ref={viewer}
          tabIndex={0}
          aria-label="Scrollable screenshot"
        >
          <Image
            src={capture.src}
            alt={capture.alt}
            width={1280}
            height={814}
            style={{ width: `${zoom * 100}%` }}
          />
        </div>
      </dialog>
    </div>
  );
}
