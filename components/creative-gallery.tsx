"use client";

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Maximize2, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import type { CreativeImage } from "@/lib/shreeji-creatives";

import { PosterArtwork as Artwork, PosterExhibition } from "./poster-exhibition";
import "@/app/shreeji-marketing.css";

export function CreativeGallery({
  images,
  featured = 0,
  collectionLabel,
  exhibition,
}: {
  images: CreativeImage[];
  featured?: number;
  collectionLabel: string;
  exhibition?: number[];
}) {
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState<string | null>(null);
  const [viewer, setViewer] = useState<{ images: CreativeImage[]; index: number } | null>(null);
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement>(null);
  const rail = useRef<HTMLUListElement>(null);
  const collection = useRef<HTMLHeadingElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const visible = filter ? images.filter(({ category }) => category === filter) : images;
  const categories = [...new Set(images.map(({ category }) => category))];
  const selected = viewer?.images[viewer.index];

  if (!images.length) return null;

  function open(list: CreativeImage[], index: number, button: HTMLElement) {
    const modal = dialog.current;
    if (!modal) return;
    opener.current = button;
    setViewer({ images: list, index });
    modal.showModal();
    close.current?.focus({ preventScroll: true });
  }

  function change(step: number) {
    setViewer(
      (current) =>
        current && {
          ...current,
          index: (current.index + step + current.images.length) % current.images.length,
        },
    );
  }

  function select(category: string | null) {
    setFilter(category);
    rail.current?.scrollTo({ left: 0, behavior: "instant" });
  }

  function scrollRail(direction: number) {
    const track = rail.current;
    if (!track) return;
    track.scrollBy({ left: direction * track.clientWidth * 0.8 });
  }

  return (
    <div className="creative-gallery">
      {exhibition && (
        <PosterExhibition
          images={exhibition.map((index) => images[index])}
          onOpen={(image, button) => open(images, images.indexOf(image), button)}
        />
      )}
      {featured > 0 && !exhibition && (
        <div className="creative-composition" role="group" aria-label="Featured posters">
          {images.slice(0, featured).map((item, index) => (
            <button
              key={item.src}
              className="creative-feature"
              type="button"
              data-cursor="project"
              aria-label={`View ${item.title}`}
              onClick={(event) => open(images, index, event.currentTarget)}
            >
              <Artwork
                image={item}
                sizes="(max-width: 660px) 54vw, (max-width: 1150px) 30vw, 320px"
              />
              <span className="creative-enlarge" aria-hidden="true">
                <Maximize2 size={17} />
              </span>
            </button>
          ))}
        </div>
      )}

      {(featured > 0 || exhibition) && (
        <div className="creative-collection-action">
          <button
            type="button"
            className="button button-outline"
            aria-expanded={expanded}
            aria-controls={id + "-collection"}
            onClick={() => {
              setExpanded(!expanded);
              if (!expanded)
                requestAnimationFrame(() => collection.current?.focus({ preventScroll: true }));
            }}
          >
            {expanded ? "Hide collection" : `Explore all ${images.length} posters`}{" "}
            <ArrowDown size={17} aria-hidden="true" />
          </button>
        </div>
      )}

      <section
        id={id + "-collection"}
        className="creative-collection"
        hidden={(featured > 0 || Boolean(exhibition)) && !expanded}
        aria-labelledby={id + "-heading"}
      >
        {(expanded || (!featured && !exhibition)) && (
          <>
            <div className="creative-rail-head">
              <h3 id={id + "-heading"} ref={collection} tabIndex={-1}>
                {collectionLabel}
              </h3>
              <div className="creative-arrows" role="group" aria-label="Scroll poster collection">
                <button
                  type="button"
                  aria-label="Scroll posters left"
                  onClick={() => scrollRail(-1)}
                >
                  <ArrowLeft size={20} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Scroll posters right"
                  onClick={() => scrollRail(1)}
                >
                  <ArrowRight size={20} aria-hidden="true" />
                </button>
              </div>
            </div>
            {categories.length > 1 && (
              <div className="creative-filters" role="group" aria-label="Filter by category">
                {[null, ...categories].map((category) => (
                  <button
                    type="button"
                    key={category ?? "all"}
                    aria-pressed={filter === category}
                    onClick={() => select(category)}
                  >
                    {category ?? "All posters"}
                  </button>
                ))}
              </div>
            )}
            <p className="creative-count" role="status">
              {visible.length} {visible.length === 1 ? "item" : "items"}
            </p>
            <ul className="creative-rail" ref={rail} aria-label={collectionLabel}>
              {visible.map((item, index) => (
                <li key={item.src}>
                  <button
                    type="button"
                    className="creative-rail-item"
                    data-cursor="project"
                    onClick={(event) => open(visible, index, event.currentTarget)}
                  >
                    <span className="sr-only">View </span>
                    <Artwork image={item} sizes="(max-width: 650px) 69vw, 268px" decorative />
                    <span>{item.title}</span>
                    <small>{item.provenance}</small>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <dialog
        className="creative-viewer"
        ref={dialog}
        aria-labelledby={id + "-viewer-title"}
        onClose={() => {
          setViewer(null);
          swipe.current = null;
          opener.current?.focus({ preventScroll: true });
        }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          change(event.key === "ArrowLeft" ? -1 : 1);
        }}
      >
        <header className="creative-viewer-head">
          <p id={id + "-viewer-title"}>{collectionLabel}</p>
          <button
            type="button"
            aria-label="Close artwork viewer"
            ref={close}
            onClick={() => dialog.current?.close()}
          >
            <X size={23} aria-hidden="true" />
          </button>
        </header>
        {viewer && selected && (
          <>
            <div
              className="creative-viewer-stage"
              onTouchStart={(event) => {
                const touch = event.touches[0];
                swipe.current =
                  event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
              }}
              onTouchCancel={() => {
                swipe.current = null;
              }}
              onTouchEnd={(event) => {
                const start = swipe.current;
                swipe.current = null;
                if (!start) return;
                const touch = event.changedTouches[0];
                const dx = touch.clientX - start.x;
                const dy = touch.clientY - start.y;
                if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) change(dx < 0 ? 1 : -1);
              }}
            >
              <Artwork
                key={selected.src}
                image={selected}
                sizes="(max-width: 700px) 96vw, 56vw"
                eager
              />
            </div>
            <footer className="creative-viewer-foot">
              <div className="creative-viewer-caption" aria-live="polite" aria-atomic="true">
                <p className="creative-count">
                  {viewer.index + 1} / {viewer.images.length} <span aria-hidden="true">·</span>{" "}
                  {selected.category}
                </p>
                <h3>{selected.title}</h3>
                <p>
                  {selected.provenance}. {selected.objective}
                </p>
                <a
                  className="text-link"
                  href={selected.src}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open full-size image <ArrowUpRight size={15} aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>
              <div className="creative-arrows" role="group" aria-label="Artwork navigation">
                <button
                  type="button"
                  aria-label="Previous artwork"
                  disabled={viewer.images.length < 2}
                  onClick={() => change(-1)}
                >
                  <ArrowLeft size={21} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next artwork"
                  disabled={viewer.images.length < 2}
                  onClick={() => change(1)}
                >
                  <ArrowRight size={21} aria-hidden="true" />
                </button>
              </div>
            </footer>
          </>
        )}
      </dialog>
    </div>
  );
}
