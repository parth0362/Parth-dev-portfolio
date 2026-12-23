"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, Command, Search, X } from "lucide-react";
import { personal, projects } from "@/lib/portfolio";
import { shreejiPath } from "@/lib/shreeji-marketing";
import { themeNames, type Theme } from "@/lib/theme";
import { useTheme } from "./theme";
import { openStudio, openTerminal } from "./portfolio-tools";

type Tool = "terminal" | "studio" | "lighting";
type Destination = { label: string; keywords?: string } & (
  { href: string } | { theme: Theme } | { tool: Tool }
);

const destinations: Destination[] = [
  { label: "Home", href: "/" },
  { label: "Explore Studio", tool: "studio" },
  { label: "Open Developer Terminal", tool: "terminal" },
  { label: "Change Studio Lighting", tool: "lighting" },
  { label: "Projects", href: "/#work" },
  { label: "Professional experience", href: "/#experience" },
  { label: "Engineering approach", href: "/#architecture" },
  { label: "Technology stack", href: "/#stack" },
  { label: "Live Demos", href: "/#lab", keywords: "developer lab" },
  { label: "Creative & digital growth", href: "/#creative" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/#contact" },
  ...projects.map((project) => ({ label: project.name, href: `/projects/${project.slug}` })),
  { label: "Explore Shreeji creative designs", href: shreejiPath + "#creative-work" },
  { label: "Contact via email", href: `mailto:${personal.email}` },
  { label: "Contact via WhatsApp", href: personal.whatsapp },
  { label: "Switch to Dark Mode", theme: "dark" },
  { label: "Switch to Light Mode", theme: "light" },
  { label: "Use System Theme", theme: "system" },
];

export function QuickNavigation() {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<Array<HTMLElement | null>>([]);
  const { preference, setPreference } = useTheme();
  const [filter, setFilter] = useState("");
  const matches = destinations.filter(({ label, keywords = "" }) =>
    `${label} ${keywords}`.toLowerCase().includes(filter.trim().toLowerCase()),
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
      if (document.querySelector("dialog:modal") && !dialog.current?.open) return;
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
        <span>Quick navigation</span>
      </button>
      <dialog
        ref={dialog}
        className="quick-dialog"
        aria-labelledby="quick-nav-title"
        onClose={() => {
          if (!document.querySelector("dialog:modal"))
            opener.current?.focus({ preventScroll: true });
        }}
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
            placeholder="Find a section, project or action"
          />
        </label>
        <p className="quick-preference">Theme preference · {themeNames[preference]}</p>
        <ul className="quick-list">
          {matches.map((item, index) => (
            <li
              key={item.label}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  const next = index + (event.key === "ArrowDown" ? 1 : -1);
                  if (next < 0) input.current?.focus();
                  else items.current[next % matches.length]?.focus();
                }
              }}
            >
              {"theme" in item || "tool" in item ? (
                <button
                  type="button"
                  ref={(node) => {
                    items.current[index] = node;
                  }}
                  aria-pressed={"theme" in item ? preference === item.theme : undefined}
                  onClick={() => {
                    dialog.current?.close();
                    if ("theme" in item) setPreference(item.theme);
                    else if (item.tool === "terminal") openTerminal(opener.current);
                    else openStudio(item.tool === "studio" ? "explore" : "lighting");
                  }}
                >
                  {item.label}
                  {"theme" in item && preference === item.theme && (
                    <Check size={15} aria-hidden="true" />
                  )}
                </button>
              ) : (
                <Link
                  ref={(node) => {
                    items.current[index] = node;
                  }}
                  href={item.href}
                  target={item.href.startsWith("https://") ? "_blank" : undefined}
                  rel={item.href.startsWith("https://") ? "noopener noreferrer" : undefined}
                  onClick={() => dialog.current?.close()}
                >
                  {item.label}
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              )}
            </li>
          ))}
          {!matches.length && <li className="quick-empty">No matching destinations.</li>}
        </ul>
      </dialog>
    </>
  );
}
