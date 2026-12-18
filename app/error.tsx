"use client";

import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";

export default function PortfolioError({ reset }: { reset: () => void }) {
  return (
    <main className="shell case-study error-shell" id="main" tabIndex={-1}>
      <h1>
        Page interrupted<span className="accent">.</span>
      </h1>
      <p className="lead">The page couldn’t load. Try again or return to the portfolio.</p>
      <div className="hero-actions">
        <button className="button button-primary" onClick={reset} type="button">
          <RotateCcw size={18} aria-hidden="true" /> Try again
        </button>
        <Link className="button button-outline" href="/">
          <ArrowLeft size={18} aria-hidden="true" /> Back to portfolio
        </Link>
      </div>
    </main>
  );
}
