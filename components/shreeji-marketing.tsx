import "@/app/shreeji-marketing.css";
import { CreativeGallery } from "./creative-gallery";
import { shreejiPosters } from "@/lib/shreeji-creatives";
import { approvedCampaignImages, shreejiMetrics } from "@/lib/shreeji-evidence";

export function ShreejiMarketingGallery() {
  return (
    <section
      className="case-chapter shreeji-creatives"
      id="creative-work"
      aria-labelledby="creative-work-title"
    >
      <header>
        <p className="eyebrow">Advertising &amp; creative design</p>
        <h2 id="creative-work-title">The campaign collection.</h2>
        <p className="chapter-intro">
          I designed these posters for Shreeji Furniture’s local marketing, pairing Gujarati
          headlines with English service cues and direct calls to message the business.
        </p>
      </header>
      <CreativeGallery
        images={shreejiPosters}
        featured={3}
        collectionLabel="Shreeji Furniture posters"
      />
      <p className="creative-provenance">
        The completed-work series uses photographs identified as finished projects in the supplied
        posters. Other interiors are shown as advertising illustrations.
      </p>
    </section>
  );
}

export function ShreejiImpact() {
  const metrics = shreejiMetrics.filter(
    (item) => item.verified && item.public && Number.isFinite(item.value),
  );
  return (
    <section
      className="case-chapter shreeji-impact"
      id="business-impact"
      aria-labelledby="business-impact-title"
    >
      <p className="eyebrow">Business impact</p>
      <h2 id="business-impact-title">Inquiries that led to paid work.</h2>
      <p className="chapter-intro">
        My Meta advertising generated WhatsApp inquiries and contributed revenue to Shreeji
        Furniture. Those conversations helped the business connect with homeowners who had specific
        furniture and interior projects in mind.
      </p>
      <div className="shreeji-outcomes">
        <div>
          <h3>A local audience</h3>
          <p>
            Campaigns and bilingual creative focused on Ahmedabad homeowners furnishing or
            renovating their homes.
          </p>
        </div>
        <div>
          <h3>A direct inquiry path</h3>
          <p>
            The website helps people explore services, and WhatsApp gives them an easy way to share
            what they need.
          </p>
        </div>
      </div>
      {metrics.length > 0 && (
        <dl className="shreeji-outcomes">
          {metrics.map((metric) => (
            <div key={metric.label + metric.reportingPeriod}>
              <dt>{metric.label}</dt>
              <dd>
                {new Intl.NumberFormat("en-IN").format(metric.value)} {metric.unit}
              </dd>
              <dd>{metric.reportingPeriod}</dd>
              {metric.explanation && <dd>{metric.explanation}</dd>}
            </div>
          ))}
        </dl>
      )}
      {approvedCampaignImages.length > 0 && (
        <div className="shreeji-campaign-evidence">
          <h3>Campaign screenshots</h3>
          <CreativeGallery
            images={approvedCampaignImages}
            collectionLabel="Approved campaign screenshots"
          />
        </div>
      )}
    </section>
  );
}
