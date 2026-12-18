import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navigation } from "@/components/navigation";

export default function NotFound() {
  return (
    <>
      <Navigation />
      <main className="shell case-study" id="main" tabIndex={-1}>
        <p className="eyebrow">404</p>
        <h1>
          Page unavailable<span className="accent">.</span>
        </h1>
        <Link href="/" className="button button-outline">
          <ArrowLeft size={18} /> Back to portfolio
        </Link>
      </main>
    </>
  );
}
