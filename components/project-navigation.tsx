"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useLayoutEffect, useRef, type ReactNode } from "react";

const originKey = "portfolio-gallery-origin";

export function GalleryLink({
  href,
  slug,
  label,
  children,
}: {
  href: string;
  slug: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      id={`study-${slug}`}
      className="text-link"
      data-cursor="project"
      aria-label={label}
      onNavigate={() => {
        const origin = { slug, scroll: window.scrollY };
        try {
          sessionStorage.setItem(originKey, JSON.stringify(origin));
          window.history.replaceState({ ...window.history.state, portfolioGallery: origin }, "");
        } catch {
          /* Native history remains available. */
        }
      }}
    >
      {children}
    </Link>
  );
}

export function BackToGallery({ slug }: { slug: string }) {
  const router = useRouter();
  const arrival = useRef<string | null>(null);
  useLayoutEffect(() => {
    try {
      const stored = sessionStorage.getItem(originKey);
      sessionStorage.removeItem(originKey);
      if (stored) {
        const origin = JSON.parse(stored) as { slug?: string; scroll?: number };
        if (origin.slug === slug && Number.isFinite(origin.scroll)) arrival.current = stored;
      }
    } catch {
      /* Direct visits use the projects anchor. */
    }
  }, [slug]);
  return (
    <Link
      className="return-link"
      href="/#work"
      onNavigate={(event) => {
        if (!arrival.current) return;
        try {
          sessionStorage.setItem("portfolio-restore-gallery", arrival.current);
          event.preventDefault();
          arrival.current = null;
          router.replace("/", { scroll: false });
        } catch {
          /* The projects anchor still works. */
        }
      }}
    >
      <ArrowLeft size={17} aria-hidden="true" /> Back to projects
    </Link>
  );
}
