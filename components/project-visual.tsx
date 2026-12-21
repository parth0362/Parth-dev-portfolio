import Image from "next/image";
import {
  ArrowRight,
  CalendarDays,
  FileText,
  GraduationCap,
  PanelsTopLeft,
  Pill,
  Receipt,
  UsersRound,
} from "lucide-react";
import type { Project } from "@/lib/portfolio";

const clinicSteps = [
  [CalendarDays, "Appointment"],
  [FileText, "Case paper"],
  [Pill, "Pharmacy"],
  [Receipt, "Billing"],
] as const;

export function ProjectVisual({ project, detail = false }: { project: Project; detail?: boolean }) {
  const screenshot = project.screenshot;
  if (!screenshot) return null;
  const image = (
    <div className="art-capture">
      <Image
        src={screenshot.src}
        alt={screenshot.alt}
        loading={detail ? "eager" : "lazy"}
        fill
        sizes="(max-width: 700px) 88vw, (max-width: 1200px) 55vw, 780px"
      />
    </div>
  );
  const art = project.slug;

  return (
    <figure className={`project-artwork art-${art} ${detail ? "art-detail" : ""}`}>
      <div
        className="art-surface"
        data-cursor-tone={
          art === "ayumanager-pro" || art === "ayurved-college-management" ? "light" : "dark-art"
        }
      >
        {art === "beige-ai" && (
          <>
            <div className="art-grid" aria-hidden="true" />
            <div className="beige-frame">{image}</div>
            <div className="beige-media" aria-hidden="true">
              <Image
                src="/projects/beige-media.webp"
                alt=""
                width={1210}
                height={217}
                sizes="(max-width: 700px) 70vw, 440px"
              />
            </div>
            <div className="beige-flow" role="group" aria-label="Conceptual production sequence">
              {["Lead", "Quote", "Shoot", "Edit", "Review", "Delivery"].map((step) => (
                <span key={step} data-review={step === "Review"}>
                  {step}
                </span>
              ))}
            </div>
          </>
        )}
        {art === "ayurved-college-management" && (
          <>
            <div className="college-paper">{image}</div>
            <div className="college-plan">
              <p>Conceptual academic workflow</p>
              <ol>
                <li>
                  <PanelsTopLeft aria-hidden="true" />{" "}
                  <span>
                    Plan term<small>Administration</small>
                  </span>
                </li>
                <li>
                  <UsersRound aria-hidden="true" />{" "}
                  <span>
                    Record attendance<small>Faculty</small>
                  </span>
                </li>
                <li>
                  <GraduationCap aria-hidden="true" />{" "}
                  <span>
                    Review records<small>Academic offices</small>
                  </span>
                </li>
              </ol>
            </div>
          </>
        )}
        {art === "ayumanager-pro" && (
          <>
            <div className="clinic-rings" aria-hidden="true" />
            <div className="clinic-page">{image}</div>
            <div className="clinic-detail" aria-hidden="true">
              <Image
                src="/projects/ayu-interface.webp"
                alt=""
                width={501}
                height={269}
                sizes="(max-width: 700px) 42vw, 330px"
              />
            </div>
            <ol className="clinic-flow" aria-label="Conceptual clinic visit">
              {clinicSteps.map(([Icon, label]) => (
                <li key={label}>
                  <Icon aria-hidden="true" />
                  {label}
                  <ArrowRight aria-hidden="true" />
                </li>
              ))}
            </ol>
          </>
        )}
        {art === "shreeji-furniture" && (
          <>
            <Image
              className="shreeji-interior"
              src="/projects/shreeji-interior.webp"
              alt="Living room featured on the Shreeji Furniture homepage"
              fill
              sizes="(max-width: 700px) 91vw, 760px"
              loading={detail ? "eager" : "lazy"}
            />
            <div className="shreeji-print">{image}</div>
            <div className="shreeji-materials" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
          </>
        )}
      </div>
      <figcaption className="art-caption">
        <span>{screenshot.caption}</span>
        {art === "beige-ai" && <span>Conceptual production flow</span>}
        {art === "ayurved-college-management" && <span>Conceptual academic workflow</span>}
        {art === "ayumanager-pro" && <span>Conceptual clinic workflow</span>}
        {art === "shreeji-furniture" && <span>Interior detail from the homepage</span>}
      </figcaption>
    </figure>
  );
}
