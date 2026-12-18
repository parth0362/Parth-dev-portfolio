"use client";

import { useLayoutEffect } from "react";

export function GalleryRestore() {
  useLayoutEffect(() => {
    try {
      const value = sessionStorage.getItem("portfolio-restore-gallery");
      sessionStorage.removeItem("portfolio-restore-gallery");
      const position = value ? JSON.parse(value) : window.history.state?.portfolioGallery;
      if (!position) return;
      const { slug, scroll } = position as { slug: string; scroll: number };
      const link = document.getElementById(`study-${slug}`);
      if (!link || !Number.isFinite(scroll)) return;
      window.scrollTo({ top: scroll, behavior: "instant" });
      link.focus({ preventScroll: true });
      const frame = requestAnimationFrame(() => {
        window.scrollTo({ top: scroll, behavior: "instant" });
        link.focus({ preventScroll: true });
      });
      return () => cancelAnimationFrame(frame);
    } catch {
      /* Browser history manages scroll when storage is unavailable. */
    }
  }, []);
  return null;
}
