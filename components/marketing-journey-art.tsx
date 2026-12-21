import {
  ArrowUpRight,
  ClipboardList,
  Handshake,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
} from "lucide-react";
import { siFacebook, siInstagram, siWhatsapp } from "simple-icons";
import { shreejiPosters } from "@/lib/shreeji-creatives";
import { PosterArtwork } from "./poster-exhibition";

export const journeyStages = [
  { id: "design", cue: "Bilingual campaign artwork" },
  { id: "advertising", cue: "Facebook and Instagram" },
  { id: "targeting", cue: "Ahmedabad, Gujarat" },
  { id: "inquiries", cue: "A direct conversation" },
  { id: "conversion", cue: "Inquiry → Scope → Customer" },
  { id: "revenue", cue: "Paid furniture and interiors work" },
] as const;

type Stage = (typeof journeyStages)[number]["id"];

export const inquiryFields = [
  {
    label: "Location",
    description: "Where the furniture or interior work is needed.",
    icon: MapPin,
  },
  {
    label: "Furniture",
    description: "The furniture or interior service the homeowner is exploring.",
    icon: ImageIcon,
  },
  {
    label: "Scope",
    description: "The rooms, requirements and details the business can discuss.",
    icon: ClipboardList,
  },
] as const;

function Brand({ icon }: { icon: typeof siFacebook }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={icon.path} fill="currentColor" />
    </svg>
  );
}

export function JourneyArt({
  stage,
  preview = false,
  inquiry = 0,
}: {
  stage: Stage;
  preview?: boolean;
  inquiry?: number;
}) {
  const FieldIcon = inquiryFields[inquiry].icon;
  return (
    <div className="journey-art" data-art={stage} aria-hidden="true">
      <div className="journey-object">
        {stage === "design" && (
          <div className="journey-prints">
            {[shreejiPosters[2], shreejiPosters[1], shreejiPosters[0]].map((poster) => (
              <div key={poster.src}>
                <PosterArtwork
                  image={poster}
                  sizes={preview ? "64px" : "(max-width: 660px) 135px, 170px"}
                  decorative
                />
              </div>
            ))}
          </div>
        )}
        {stage === "advertising" && (
          <div className="journey-ads">
            <div className="journey-feed">
              <Brand icon={siFacebook} />
              <div className="journey-ad-window">
                <ImageIcon />
              </div>
              <span>Facebook</span>
            </div>
            <div className="journey-feed">
              <Brand icon={siInstagram} />
              <div className="journey-ad-window">
                <ImageIcon />
              </div>
              <span>Instagram</span>
            </div>
          </div>
        )}
        {stage === "targeting" && (
          <div className="journey-map">
            <i className="journey-river" />
            <div className="journey-map-target">
              <MapPin />
            </div>
            <span>Ahmedabad</span>
          </div>
        )}
        {stage === "inquiries" && (
          <div className="journey-chat" data-inquiry={inquiry}>
            <div className="journey-chat-brand">
              <Brand icon={siWhatsapp} /> <span>WhatsApp</span>
            </div>
            <div className="journey-placeholder">
              <i />
              <i />
              <i />
            </div>
            <div className="journey-chat-topic" key={inquiry}>
              <FieldIcon /> <span>{inquiryFields[inquiry].label}</span>
            </div>
          </div>
        )}
        {stage === "conversion" && (
          <div className="journey-handoff">
            {[
              { icon: MessageCircle, label: "Inquiry" },
              { icon: ClipboardList, label: "Scope" },
              { icon: Handshake, label: "Customer" },
            ].map(({ icon: Icon, label }) => (
              <div key={label}>
                <Icon />
                <span>{label}</span>
              </div>
            ))}
          </div>
        )}
        {stage === "revenue" && (
          <div className="journey-rise">
            <i />
            <i />
            <i />
            <span className="journey-rise-arrow">
              <ArrowUpRight />
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
