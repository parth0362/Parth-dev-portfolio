"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const key = "portfolio-graphics";
const options = ["auto", "high", "performance"] as const;
type Preference = (typeof options)[number];
type Tier = "high" | "medium" | "low";

const Graphics = createContext<{
  preference: Preference;
  tier: Tier;
  setPreference: (preference: Preference) => void;
}>({ preference: "auto", tier: "medium", setPreference: () => {} });

export function GraphicsProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState<Preference>("auto");
  const [automatic, setAutomatic] = useState<Tier>("medium");

  useEffect(() => {
    const compact = matchMedia("(max-width: 800px), (pointer: coarse)");
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    function estimate() {
      setAutomatic(
        compact.matches
          ? "low"
          : (memory && memory < 6) || navigator.hardwareConcurrency < 6
            ? "medium"
            : "high",
      );
    }
    function read() {
      try {
        const saved = options.find((option) => option === localStorage.getItem(key));
        setPreference(saved ?? "auto");
      } catch {
        // Graphics still works with session-local state.
      }
    }
    function sync(event: StorageEvent) {
      if (event.key === key || event.key === null) read();
    }
    const frame = requestAnimationFrame(() => {
      estimate();
      read();
    });
    compact.addEventListener("change", estimate);
    window.addEventListener("storage", sync);
    return () => {
      cancelAnimationFrame(frame);
      compact.removeEventListener("change", estimate);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const tier = preference === "auto" ? automatic : preference === "high" ? "high" : "low";
  useEffect(() => {
    document.documentElement.dataset.graphics = tier;
  }, [tier]);

  return (
    <Graphics.Provider
      value={{
        preference,
        tier,
        setPreference(next) {
          setPreference(next);
          try {
            localStorage.setItem(key, next);
          } catch {
            /* Session-local state remains active. */
          }
        },
      }}
    >
      {children}
    </Graphics.Provider>
  );
}

export function useGraphics() {
  return useContext(Graphics);
}

export function GraphicsControl() {
  const { preference, setPreference } = useGraphics();
  return (
    <label className="graphics-control">
      <span>Graphics quality</span>
      <select
        value={preference}
        onChange={(event) => setPreference(options[event.currentTarget.selectedIndex])}
      >
        <option value="auto">Auto</option>
        <option value="high">High</option>
        <option value="performance">Performance</option>
      </select>
    </label>
  );
}
