"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Download, Menu, X } from "lucide-react";
import { QuickNavigation } from "./quick-navigation";
import { ThemeControl } from "./theme-control";
import { Monogram } from "./brand";

const links = [
  { id: "work", name: "Projects" },
  { id: "experience", name: "Experience" },
  { id: "architecture", name: "Engineering" },
  { id: "stack", name: "Stack" },
  { id: "lab", name: "Live Demos" },
  { id: "creative", name: "Creative" },
  { id: "about", name: "About" },
];

export function Navigation({ home = false }: { home?: boolean }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const menuButton = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  const linkTo = (id: string) => (home ? `#${id}` : `/#${id}`);

  useEffect(() => {
    if (!home) return;
    const sections = [...links, { id: "contact" }].flatMap(({ id }) => {
      const node = document.getElementById(id);
      return node ? [node] : [];
    });
    let observer: IntersectionObserver | undefined;
    function observe() {
      observer?.disconnect();
      const top = Math.round(window.innerHeight * 0.35);
      function update() {
        const current = sections.find((section) => {
          const rect = section.getBoundingClientRect();
          return rect.top <= top + 1 && rect.bottom > top;
        });
        setActive(current?.id ?? "");
      }
      observer = new IntersectionObserver(update, {
        rootMargin: `-${top}px 0px -${window.innerHeight - top - 1}px 0px`,
      });
      sections.forEach((section) => observer?.observe(section));
      update();
    }
    observe();
    window.addEventListener("resize", observe);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", observe);
    };
  }, [home]);

  useEffect(() => {
    if (!open) return;
    const desktop = matchMedia("(min-width: 1000px)");
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setOpen(false);
    };
    const resize = () => {
      if (desktop.matches) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    desktop.addEventListener("change", resize);
    return () => {
      document.removeEventListener("pointerdown", outside);
      desktop.removeEventListener("change", resize);
    };
  }, [open]);

  return (
    <header
      ref={header}
      className="site-header"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          menuButton.current?.focus();
        }
      }}
    >
      <div className="shell-wide nav-inner">
        <a
          href={home ? "#top" : "/"}
          className="brand"
          aria-label="Parth Panchal, home"
          onClick={() => setOpen(false)}
        >
          <Monogram className="brand-icon" />
          <span className="brand-name">Parth Panchal</span>
        </a>
        <nav aria-label="Main navigation" className="desktop-nav">
          {links.map(({ id, name }) => (
            <a key={id} href={linkTo(id)} aria-current={active === id ? "location" : undefined}>
              {name}
            </a>
          ))}
        </nav>
        <div className="nav-actions">
          <QuickNavigation />
          <ThemeControl />
          <a
            className="nav-resume"
            href="/resume.pdf"
            download
          >
            <Download size={15} aria-hidden="true" /> <span>Download Resume</span>
          </a>
          <a
            className="nav-contact"
            href={linkTo("contact")}
            aria-current={active === "contact" ? "location" : undefined}
          >
            Get in touch <ArrowUpRight size={16} />
          </a>
        </div>
        <button
          type="button"
          className="menu-toggle"
          ref={menuButton}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={23} /> : <Menu size={23} />}
        </button>
      </div>
      <nav
        id="mobile-navigation"
        className="mobile-nav"
        aria-label="Mobile navigation"
        hidden={!open}
      >
        {[
          { id: "top", name: "Home" },
          ...links,
          { id: "education", name: "Education" },
          { id: "contact", name: "Contact" },
        ].map(({ id, name }) => (
          <a
            key={id}
            href={linkTo(id)}
            aria-current={active === id ? "location" : undefined}
            onClick={() => {
              setOpen(false);
              if (!home) return;
              const target = document.getElementById(id);
              const heading = target?.querySelector<HTMLElement>("h1, h2, h3") ?? target;
              heading?.setAttribute("tabindex", "-1");
              requestAnimationFrame(() => heading?.focus({ preventScroll: true }));
            }}
          >
            {name}
          </a>
        ))}
        <a
          className="mobile-resume-link"
          href="/resume.pdf"
          download
          onClick={() => setOpen(false)}
        >
          <Download size={16} aria-hidden="true" /> Download Resume
        </a>
      </nav>
    </header>
  );
}
