"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Command, Search, X } from "lucide-react";
import { personal, projects } from "@/lib/portfolio";

const destinations = [
  { label: "Home", href: "/" },
  { label: "Selected work", href: "/#work" },
  { label: "Professional experience", href: "/#experience" },
  { label: "Engineering approach", href: "/#architecture" },
  { label: "Technology stack", href: "/#stack" },
  { label: "Developer Lab", href: "/#lab" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/#contact" },
  ...projects.map((project) => ({ label: project.name, href: `/projects/${project.slug}` })),
  { label: "Contact via email", href: `mailto:${personal.email}` },
  { label: "Contact via WhatsApp", href: personal.whatsapp },
];

export function QuickNavigation() {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<Array<HTMLAnchorElement | null>>([]);
  const [filter, setFilter] = useState("");
  const matches = destinations.filter(({ label }) =>
    label.toLowerCase().includes(filter.trim().toLowerCase()),
  );

  function open() {
    if (!dialog.current || dialog.current.open) return;
    const focused = document.activeElement;
    opener.current =
      focused instanceof HTMLElement && focused !== document.body ? focused : trigger.current;
    setFilter("");
    dialog.current.showModal();
    input.current?.focus();
  }

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (
        event.repeat ||
        !(event.ctrlKey || event.metaKey) ||
        event.altKey ||
        event.key.toLowerCase() !== "k"
      )
        return;
      if (document.querySelector("dialog[open]") && !dialog.current?.open) return;
      event.preventDefault();
      if (dialog.current?.open) dialog.current.close();
      else open();
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  return (
    <>
      <button
        type="button"
        ref={trigger}
        className="quick-open"
        aria-label="Open quick navigation"
        onClick={open}
      >
        <Command size={15} />
        <span>Quick links</span>
      </button>
      <dialog
        ref={dialog}
        className="quick-dialog"
        aria-labelledby="quick-nav-title"
        onClose={() => opener.current?.focus({ preventScroll: true })}
      >
        <div className="quick-head">
          <h2 id="quick-nav-title">Go to</h2>
          <button
            type="button"
            aria-label="Close quick navigation"
            onClick={() => dialog.current?.close()}
          >
            <X size={21} />
          </button>
        </div>
        <label className="quick-field">
          <Search size={19} />
          <span className="sr-only">Search destinations</span>
          <input
            ref={input}
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                items.current[0]?.focus();
              }
              if (event.key === "Enter" && matches.length) {
                event.preventDefault();
                items.current[0]?.click();
              }
            }}
            placeholder="Find a section, project or contact action"
          />
        </label>
        <ul className="quick-list">
          {matches.map(({ label, href }, index) => (
            <li key={href}>
              <Link
                ref={(node) => {
                  items.current[index] = node;
                }}
                href={href}
                target={href.startsWith("https://") ? "_blank" : undefined}
                rel={href.startsWith("https://") ? "noopener noreferrer" : undefined}
                onClick={() => dialog.current?.close()}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                    event.preventDefault();
                    const next = index + (event.key === "ArrowDown" ? 1 : -1);
                    if (next < 0) input.current?.focus();
                    else items.current[next % matches.length]?.focus();
                  }
                }}
              >
                {label}
                <ArrowUpRight size={15} />
              </Link>
            </li>
          ))}
          {!matches.length && <li className="quick-empty">No matching destinations.</li>}
        </ul>
      </dialog>
    </>
  );
}
