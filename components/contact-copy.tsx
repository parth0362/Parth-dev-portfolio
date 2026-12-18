"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function ContactCopy({ email }: { email: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "unavailable">("idle");
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );
  async function copy() {
    if (timer.current !== null) window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(email);
      setStatus("copied");
    } catch {
      setStatus("unavailable");
    }
    timer.current = window.setTimeout(() => setStatus("idle"), 2600);
  }
  return (
    <div className="contact-copy">
      <button type="button" className="copy-email" onClick={copy}>
        {status === "copied" ? <Check size={16} /> : <Copy size={16} />}{" "}
        {status === "copied" ? "Copied" : "Copy email"}
      </button>
      <span aria-live="polite" className="sr-only">
        {status === "copied"
          ? "Email copied to clipboard"
          : status === "unavailable"
            ? "Clipboard unavailable. You can select the email address above."
            : ""}
      </span>
    </div>
  );
}
