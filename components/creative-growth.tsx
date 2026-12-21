import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { projects } from "@/lib/portfolio";
import { shreejiPosters } from "@/lib/shreeji-creatives";
import { shreejiGrowth, shreejiPath } from "@/lib/shreeji-marketing";
import { CreativeGallery } from "./creative-gallery";
import { MarketingJourney } from "./marketing-journey";
import "@/app/creative-growth.css";

const business = projects.find(({ slug }) => slug === "shreeji-furniture")!;

export function CreativeGrowth() {
  return (
    <section
      className="creative-growth section-space"
      id="creative"
      data-light="creative"
      aria-labelledby="creative-title"
    >
      <div className="shell-wide">
        <header className="section-heading creative-growth-heading" data-reveal>
          <div>
            <p className="eyebrow">Beyond the code</p>
            <h2 id="creative-title">
              Engineering meets{" "}
              <em>
                creativity<span className="accent">.</span>
              </em>
            </h2>
          </div>
          <div className="creative-growth-intro">
            <p className="eyebrow">{business.name}</p>
            <p>
              {shreejiGrowth.summary} I refined the campaigns around WhatsApp inquiries, some of
              which led to paid furniture work.
            </p>
            <div className="creative-growth-links">
              <Link href={shreejiPath} className="text-link">
                View case study <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <a
                href={business.url}
                className="text-link"
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="external"
              >
                Visit business website <ArrowUpRight size={17} aria-hidden="true" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </div>
          </div>
        </header>
        <CreativeGallery
          images={shreejiPosters}
          exhibition={[0, 1, 2, 3, 8]}
          collectionLabel="Shreeji Furniture posters"
        />
        <div className="creative-journey">
          <h3 className="creative-journey-title">From creative to customer</h3>
          <MarketingJourney />
        </div>
      </div>
    </section>
  );
}
