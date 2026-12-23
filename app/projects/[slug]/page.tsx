import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Navigation } from "@/components/navigation";
import { Reveals } from "@/components/reveals";
import { BackToGallery } from "@/components/project-navigation";
import { ScreenshotGallery } from "@/components/screenshot-gallery";
import { ShreejiImpact, ShreejiMarketingGallery } from "@/components/shreeji-marketing";
import { Workflow } from "@/components/workflow";
import { MarketingJourney } from "@/components/marketing-journey";
import { caseStudies } from "@/lib/case-studies";
import { ProjectVisual } from "@/components/project-visual";
import { ProjectTilt } from "@/components/project-tilt";
import { experience, personal, projects } from "@/lib/portfolio";
import { publicSiteUrl } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((item) => item.slug === slug);
  if (!project) return {};
  const title =
    slug === "shreeji-furniture"
      ? "Shreeji Furniture — Website Development & Digital Marketing"
      : project.name;
  const images = project.screenshot
    ? [{ url: project.screenshot.src, alt: project.screenshot.alt }]
    : undefined;
  return {
    title,
    description: project.summary,
    alternates: publicSiteUrl ? { canonical: `/projects/${slug}` } : undefined,
    openGraph: {
      type: "article",
      title: `${title} · Parth Panchal`,
      description: project.summary,
      url: publicSiteUrl ? `/projects/${slug}` : undefined,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} · Parth Panchal`,
      description: project.summary,
      images,
    },
  };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const index = projects.findIndex((item) => item.slug === slug);
  const project = projects[index];
  const study = caseStudies[slug];
  if (!project || !study) notFound();
  const shreeji = slug === "shreeji-furniture";
  const next = projects[(index + 1) % projects.length];
  const organization = experience.find(({ id }) => id === project.organization);
  const schema = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.name,
    description: project.summary,
    ...(shreeji && {
      keywords: ["Website development", "Meta advertising", "Creative design", "Ahmedabad"],
    }),
    about: { "@type": "Thing", name: project.name, url: project.url },
    author: { "@type": "Person", name: personal.name, url: publicSiteUrl },
    url: publicSiteUrl ? `${publicSiteUrl}/projects/${slug}` : undefined,
    image:
      publicSiteUrl && project.screenshot
        ? new URL(project.screenshot.src, publicSiteUrl).href
        : undefined,
  };

  return (
    <>
      <Navigation />
      <main
        id="main"
        data-light={project.tone}
        className={`case-study study-${slug} tone-${project.tone}`}
        tabIndex={-1}
      >
        <div className="shell-wide case-intro">
          <BackToGallery slug={slug} />
          <header className="case-header">
            <div className="case-hero-copy">
              <p className="eyebrow">{project.category}</p>
              <h1 className="type-mask">
                <span data-intro-line>
                  {project.name}
                  <span className="accent">.</span>
                </span>
              </h1>
              <p className="case-deck">{study.headline}</p>
              <p className="lead">{project.summary}</p>
              <dl className="project-summary-pairs case-summary-pairs">
                <div>
                  <dt className="mono">Problem</dt>
                  <dd>{project.problem}</dd>
                </div>
                <div>
                  <dt className="mono">What I built</dt>
                  <dd>{project.built}</dd>
                </div>
              </dl>
            </div>
            {project.screenshot && <ProjectVisual project={project} detail />}
          </header>
          <dl className="case-meta">
            <div>
              <dt className="eyebrow">Industry</dt>
              <dd>{project.industry}</dd>
            </div>
            <div>
              <dt className="eyebrow">My role</dt>
              <dd>{project.role}</dd>
              {organization && (
                <dd>
                  <Link className="case-company" href={`/#${organization.id}`}>
                    {organization.company} <ArrowUpRight size={14} />
                  </Link>
                </dd>
              )}
            </div>
            <div className="case-website">
              <dt className="eyebrow">Website</dt>
              <dd>
                <a
                  href={project.url}
                  className="text-link"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit website · ${project.domain} (opens in a new tab)`}
                >
                  {project.domain} <ArrowUpRight size={17} />
                </a>
              </dd>
            </div>
          </dl>
        </div>

        <div className="case-editorial shell-wide">
          <aside className="case-index">
            <nav aria-label="Case study contents">
              <p className="eyebrow">On this page</p>
              <a href="#overview">Overview</a>
              <a href="#role">My role</a>
              {shreeji && <a href="#creative-work">Creative work</a>}
              <a href="#workflow">{shreeji ? "Marketing workflow" : "Workflow"}</a>
              {shreeji && <a href="#business-impact">Business impact</a>}
              <a href="#technical-work">Technical work</a>
              {project.screenshot && (
                <a href="#gallery">{shreeji ? "Website gallery" : "Gallery"}</a>
              )}
            </nav>
          </aside>
          <div className="case-sections">
            <section id="overview" className="case-chapter" data-reveal>
              <p className="eyebrow">Project overview</p>
              <h2>The brief.</h2>
              <p className="chapter-intro">{study.context}</p>
              <div className="case-audience">
                <p className="eyebrow">Who it serves</p>
                <p>{study.audience}</p>
              </div>
            </section>
            <section id="role" className="case-chapter" data-reveal>
              <h2>My role and responsibilities</h2>
              <p className="chapter-intro">{study.role}</p>
              <div className="case-work-grid">
                {study.work.map(({ title, description }) => (
                  <div key={title}>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </div>
                ))}
              </div>
            </section>
            {shreeji && <ShreejiMarketingGallery />}
            <section id="workflow" className="case-chapter" data-reveal>
              <h2>{study.workflow.title}</h2>
              {shreeji ? <MarketingJourney /> : <Workflow flow={study.workflow} />}
            </section>
            {shreeji && <ShreejiImpact />}
            <section id="technical-work" className="case-chapter" data-reveal>
              <h2>Technical considerations</h2>
              <div className="case-work-grid">
                {study.engineering.map(({ title, description }) => (
                  <div key={title}>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </div>
                ))}
              </div>
              {study.tools && (
                <div className="case-integrations">
                  <h3>Integrations I worked on</h3>
                  <ul>
                    {study.tools.map((tool) => (
                      <li key={tool}>{tool}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="case-capabilities">
                <h3>Platform capabilities</h3>
                <ul>
                  {project.publicFeatures.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
              </div>
              {study.opportunity && (
                <div className="case-audience">
                  <p className="eyebrow">Opportunity</p>
                  <p>{study.opportunity}</p>
                </div>
              )}
            </section>
            {project.screenshot && (
              <section id="gallery" className="case-chapter" data-reveal>
                <h2>{shreeji ? "Website gallery" : "Project gallery"}</h2>
                <ScreenshotGallery capture={project.screenshot} />
              </section>
            )}
          </div>
        </div>
        <Link
          className="next-project shell-wide"
          data-cursor="project"
          href={`/projects/${next.slug}`}
        >
          <div>
            <p className="eyebrow">Next project</p>
            <h2>{next.name}</h2>
          </div>
          <ArrowRight size={37} />
        </Link>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
        />
      </main>
      <Reveals />
      <ProjectTilt />
    </>
  );
}
