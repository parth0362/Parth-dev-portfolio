"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { studioNames, themeNames, themes } from "@/lib/theme";
import { useTheme } from "./theme";

const icons = { dark: Moon, light: Sun, system: Monitor };

export function ThemeControl() {
  const { preference, resolved, setPreference } = useTheme();
  const [open, setOpen] = useState(false);
  const group = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useId();

  useEffect(() => {
    if (!open) return;
    group.current
      ?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
      ?.focus({ preventScroll: true });
    function dismiss(event: Event) {
      if (event.target instanceof Node && !group.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);

  function close() {
    trigger.current?.focus({ preventScroll: true });
    setOpen(false);
  }

  return (
    <div
      className="theme-control"
      ref={group}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.stopPropagation();
          close();
        }
      }}
    >
      <button
        type="button"
        className="theme-trigger"
        ref={trigger}
        aria-label={`Theme preference, ${themeNames[preference]}`}
        title={studioNames[resolved]}
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen(!open)}
      >
        <span className="theme-dial" aria-hidden="true">
          <Moon className="theme-moon" size={17} />
          <Sun className="theme-sun" size={19} />
        </span>
      </button>
      <div
        className="theme-panel"
        id={panel}
        hidden={!open}
        role="group"
        aria-label="Theme preference"
      >
        <p>{studioNames[resolved]}</p>
        {themes.map((theme) => {
          const Icon = icons[theme];
          return (
            <button
              key={theme}
              type="button"
              aria-pressed={theme === preference}
              onClick={() => {
                setPreference(theme);
                close();
              }}
            >
              <Icon size={16} aria-hidden="true" />
              {themeNames[theme]}
              {theme === preference && <Check size={15} aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
