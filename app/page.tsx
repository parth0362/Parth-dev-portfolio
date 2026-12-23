import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  GraduationCap,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { ContactCopy } from "@/components/contact-copy";
import { ContactForm } from "@/components/contact-form";
import { DeveloperLab } from "@/components/lab/developer-lab";
import { Architecture } from "@/components/architecture";
import { SpatialPreview } from "@/components/spatial-preview";
import { GalleryLink } from "@/components/project-navigation";
import { GalleryRestore } from "@/components/gallery-restore";
import { Navigation } from "@/components/navigation";
import { GitHubIcon, LinkedInIcon, Monogram } from "@/components/brand";
import { ProjectVisual } from "@/components/project-visual";
import { Reveals } from "@/components/reveals";
import { ProjectTilt } from "@/components/project-tilt";
import { ExperienceTimeline } from "@/components/experience-timeline";
import { Stack } from "@/components/stack";
import { CreativeGrowth } from "@/components/creative-growth";
import { ProjectPreview } from "@/components/project-preview";
import { shreejiPath } from "@/lib/shreeji-marketing";
import { caseStudies } from "@/lib/case-studies";
import { Studio } from "@/components/studio/studio";
import { experience, personal, projects } from "@/lib/portfolio";
import { publicSiteUrl } from "@/lib/site";

export const metadata: Metadata = { alternates: publicSiteUrl ? { canonical: "/" } : undefined };

export default function Home() {
  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: personal.name,
    jobTitle: "Full-Stack Developer & Product Owner",
    email: personal.email,
    telephone: personal.telephone,
    worksFor: experience.map((role) => ({
      "@type": "Organization",
      name: role.company,
      ...("website" in role ? { url: role.website } : {}),
    })),
    homeLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Ahmedabad",
        addressRegion: "Gujarat",
        addressCountry: "IN",
      },
    },
    url: publicSiteUrl,
  };

  return (
    <div id="top">
      <GalleryRestore />
      <Navigation home />
      <main id="main" tabIndex={-1}>
        <section
          className="hero shell-wide"
          data-light="studio"
          data-studio-story
          aria-labelledby="hero-heading"
        >
          <div className="hero-copy">
            <div>
              <p className="eyebrow hero-eyebrow" data-intro>
                Full-Stack Developer <span aria-hidden="true">/</span> Ahmedabad, IN
              </p>
              <h1 id="hero-heading">
                <span className="type-mask">
                  <span data-intro-line>Parth</span>
                </span>{" "}
                <span className="type-mask hero-surname">
                  <span data-intro-line>
                    Panchal
                    <i className="hero-period" aria-hidden="true">
                      .
                    </i>
                  </span>
                </span>
              </h1>
              <p className="hero-tagline" data-intro>
                Beyond the Code.
              </p>
              <p className="hero-description" data-intro>
                I build the interfaces, APIs and workflows behind software people use every day.
              </p>
              <div className="hero-actions" data-intro>
                <a className="button button-primary" data-magnetic href="#work">
                  Explore my projects <ArrowUpRight size={19} aria-hidden="true" />
                </a>
                <a className="button button-outline" href="#contact">
                  Get in touch <ArrowRight size={18} />
                </a>
              </div>
            </div>
            <a className="hero-scroll mono" href="#work">
              <ArrowDown size={16} aria-hidden="true" /> Projects
            </a>
          </div>

          <Studio
            previews={projects.map(({ slug, name }) => ({
              slug,
              name,
              flow: caseStudies[slug].workflow,
            }))}
          />
        </section>

        <section className="selected-work" data-light="work" id="work" aria-labelledby="work-title">
          <header className="section-heading shell-wide" data-reveal>
            <div>
              <p className="eyebrow">Portfolio</p>
              <h2 id="work-title">
                Engineering <em>in Action.</em>
              </h2>
            </div>
            <p>
              Real-world applications, thoughtful engineering, and digital solutions built to solve
              meaningful business challenges.
            </p>
          </header>
          <div className="project-gallery shell-wide">
            {[projects[0], projects[2], projects[1], projects[3]].map((project) => (
              <article
                className={`project-feature tone-${project.tone} feature-${project.slug}`}
                key={project.slug}
                data-reveal
              >
                <div className="project-feature-art">
                  <ProjectVisual project={project} />
                </div>
                <div className="project-feature-copy">
                  <p className="eyebrow">{project.category}</p>
                  <h3>{project.card}</h3>
                  <p className="project-feature-role">
                    {project.role}
                    {project.organization && (
                      <>
                        {" "}
                        <span aria-hidden="true">/</span>{" "}
                        {experience.find((item) => item.id === project.organization)?.company}
                      </>
                    )}
                  </p>
                  <p>{project.summary}</p>
                  <dl className="project-summary-pairs">
                    <div>
                      <dt className="mono">Problem</dt>
                      <dd>{project.problem}</dd>
                    </div>
                    <div>
                      <dt className="mono">What I built</dt>
                      <dd>{project.built}</dd>
                    </div>
                  </dl>
                  <div className="project-feature-actions">
                    <GalleryLink
                      href={`/projects/${project.slug}`}
                      slug={project.slug}
                      label={`View case study for ${project.name}`}
                    >
                      View case study <ArrowRight size={17} aria-hidden="true" />
                    </GalleryLink>
                    <a
                      className="text-link project-website"
                      href={project.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Visit website for ${project.name} (opens in a new tab)`}
                    >
                      Visit website <ArrowUpRight size={16} aria-hidden="true" />
                    </a>
                  </div>
                  <ProjectPreview
                    project={{
                      slug: project.slug,
                      name: project.name,
                      flow: caseStudies[project.slug].workflow,
                    }}
                  />
                </div>
              </article>
            ))}
          </div>
        </section>

        <section
          className="experience-section section-space"
          id="experience"
          data-light="experience"
          aria-labelledby="experience-title"
        >
          <div className="shell-wide">
            <header className="section-heading" data-reveal>
              <div>
                <p className="eyebrow">Concurrent roles</p>
                <h2 id="experience-title">
                  Professional
                  <br />
                  experience<span className="accent">.</span>
                </h2>
              </div>
              <p>
                At Shambhavi Technovation I build MERN applications and own product decisions for
                AyuManager Pro. At Revurge I build the operations and integrations behind BEIGE AI.
              </p>
            </header>
            <div className="experience-grid experience-timeline">
              <div className="experience-timeline-line" aria-hidden="true">
                <span className="experience-timeline-progress" />
              </div>
              {experience.map((role, index) => (
                <article
                  className={`experience-role experience-${role.id}`}
                  id={role.id}
                  key={role.id}
                  data-reveal
                  data-side={index % 2 === 0 ? "left" : "right"}
                >
                  <span className="timeline-node" aria-hidden="true" />
                  <div className="role-status">
                    <span className="mono">
                      <i aria-hidden="true" />
                      {role.status}
                    </span>
                  </div>
                  <h3>{role.company}</h3>
                  <p className="role-title">{role.designation}</p>
                  <p className="role-summary">{role.summary}</p>
                  <ul className="role-areas">
                    {role.areas.map((area) => (
                      <li key={area}>{area}</li>
                    ))}
                  </ul>
                  <div className="role-project">
                    <p>{role.projectContext}</p>
                    <Link className="text-link" href={`/projects/${role.project}`}>
                      {role.projectName} <ArrowUpRight size={16} />
                    </Link>
                  </div>
                  {"website" in role && (
                    <a
                      className="company-link"
                      href={role.website}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Company website <ArrowUpRight size={15} />
                    </a>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>

        <Architecture />

        <section
          className="stack-section section-space"
          data-light="stack"
          id="stack"
          aria-labelledby="stack-title"
        >
          <header className="section-heading shell-wide" data-reveal>
            <div>
              <p className="eyebrow">Technology stack</p>
              <h2 id="stack-title">
                Tools of
                <br />
                the trade<span className="accent">.</span>
              </h2>
            </div>
            <p>Explore the tools I use across interfaces, APIs, databases and deployment.</p>
          </header>
          <Stack />
        </section>

        <DeveloperLab />

        <CreativeGrowth />

        <section
          className="about-section section-space shell-wide"
          id="about"
          data-light="about"
          aria-labelledby="about-title"
        >
          <div className="about-header" data-reveal>
            <div>
              <p className="eyebrow">About me</p>
              <h2 id="about-title">
                Products built
                <br />
                around people<span className="accent">.</span>
              </h2>
            </div>
            <SpatialPreview scene="globe" className="about-globe">
              <div className="globe-fallback" aria-label="Wireframe globe marking Ahmedabad, India">
                <svg viewBox="0 0 220 220" fill="none" aria-hidden="true">
                  <circle cx="110" cy="110" r="84" stroke="currentColor" strokeOpacity="0.45" />
                  <ellipse cx="110" cy="110" rx="54" ry="84" stroke="currentColor" strokeOpacity="0.35" />
                  <ellipse cx="110" cy="110" rx="24" ry="84" stroke="currentColor" strokeOpacity="0.35" />
                  <ellipse cx="110" cy="110" rx="84" ry="26" stroke="currentColor" strokeOpacity="0.65" className="globe-equator" />
                  <ellipse cx="110" cy="72" rx="75" ry="18" stroke="currentColor" strokeOpacity="0.3" />
                  <ellipse cx="110" cy="148" rx="75" ry="18" stroke="currentColor" strokeOpacity="0.3" />
                  <circle cx="122" cy="82" r="11" stroke="currentColor" strokeOpacity="0.55" className="globe-pulse" />
                  <circle cx="122" cy="82" r="4.5" fill="currentColor" className="globe-pin" />
                </svg>
                <span className="mono globe-caption">Ahmedabad · 23.02°N, 72.57°E</span>
              </div>
            </SpatialPreview>
          </div>
          <div className="about-details">
            <div className="about-copy" data-reveal>
              <p className="lead">I’m Parth Panchal, a developer based in Ahmedabad, Gujarat.</p>
              <p>
                I work across the application lifecycle, from designing interfaces and building APIs
                to managing databases, integrating services and deploying applications.
              </p>
              <p>
                At Shambhavi Technovation, product ownership for AyuManager Pro lets me work
                directly with the workflows the software supports. At Revurge, I build features and
                integrations for the BEIGE AI platform.
              </p>
              <p>
                Alongside my full-stack and product work, I support my family’s furniture business
                with{" "}
                <Link className="text-link" href={shreejiPath}>
                  website development and digital growth
                </Link>
                , including Meta advertising, bilingual creative and local customer acquisition.
              </p>
            </div>
            <div className="education" id="education" data-reveal>
              <SpatialPreview scene="education">
                <GraduationCap size={41} aria-hidden="true" />
              </SpatialPreview>
              <p className="eyebrow">Education</p>
              <h3>Master of Computer Applications (MCA)</h3>
              <p>Silver Oak University</p>
              <p className="education-place">
                <MapPin size={15} /> {personal.location}
              </p>
            </div>
          </div>
        </section>

        <section
          className="contact-section"
          data-light="contact"
          id="contact"
          aria-labelledby="contact-title"
        >
          <div className="shell-wide contact-inner">
            <div className="contact-intro" data-reveal>
              <p className="eyebrow">Get in touch</p>
              <h2 id="contact-title">
                Let’s build
                <br />
                <em>something.</em>
              </h2>
              <div className="contact-email-row">
                <a
                  className="contact-email"
                  href={`mailto:${personal.email}`}
                  aria-label={`Send an email to ${personal.email}`}
                >
                  <Mail size={20} aria-hidden="true" /> {personal.email}{" "}
                  <ArrowUpRight size={19} aria-hidden="true" />
                </a>
                <ContactCopy email={personal.email} />
              </div>
              <div className="contact-actions">
                <a
                  className="button button-outline"
                  href={personal.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={18} aria-hidden="true" /> Chat on WhatsApp{" "}
                  <ArrowUpRight size={16} aria-hidden="true" />
                </a>
                <a className="button button-outline" href={`tel:${personal.telephone}`}>
                  <Phone size={17} aria-hidden="true" /> {personal.phone}
                </a>
              </div>
              <div className="contact-socials" aria-label="Social profiles">
                <a
                  className="social-icon-link"
                  href={personal.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub (opens in a new tab)"
                >
                  <GitHubIcon />
                  <span>GitHub</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
                <a
                  className="social-icon-link"
                  href={personal.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn (opens in a new tab)"
                >
                  <LinkedInIcon />
                  <span>LinkedIn</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </div>
              <p className="contact-place mono">
                <MapPin size={16} aria-hidden="true" /> {personal.location}
              </p>
              <SpatialPreview scene="contact" className="contact-sculpture">
                <div className="about-mark" aria-hidden="true">
                  <div>
                    <Monogram />
                  </div>
                </div>
              </SpatialPreview>
            </div>
            <ContactForm email={personal.email} whatsapp={personal.whatsapp} />
          </div>
        </section>
      </main>
      <footer className="site-footer shell-wide">
        <div className="footer-main">
          <a className="brand" href="#top">
            <Monogram className="brand-icon" />
            <span className="brand-name">Parth Panchal</span>
          </a>
          <a className="back-top" href="#top">
            Back to top <ArrowUp size={17} />
          </a>
        </div>
        <div className="footer-bottom">
          <small>© {new Date().getUTCFullYear()} Parth Panchal</small>
          <nav aria-label="Footer navigation">
            <a href="#work">Projects</a>
            <a href="#experience">Experience</a>
            <a href="#architecture">Engineering</a>
            <a href="#lab">Live Demos</a>
            <a href="#creative">Creative</a>
            <a href="#education">Education</a>
            <a href={`mailto:${personal.email}`}>Email</a>
            <a href={personal.whatsapp} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
            <a
              className="footer-social-link"
              href={personal.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub (opens in a new tab)"
            >
              <GitHubIcon width={15} height={15} />
              <span>GitHub</span>
            </a>
            <a
              className="footer-social-link"
              href={personal.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn (opens in a new tab)"
            >
              <LinkedInIcon width={15} height={15} />
              <span>LinkedIn</span>
            </a>
          </nav>
        </div>
      </footer>
      <Reveals />
      <ProjectTilt />
      <ExperienceTimeline />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema).replace(/</g, "\\u003c") }}
      />
    </div>
  );
}
