"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import { Workflow } from "./workflow";
import type { CaseStudy } from "@/lib/case-studies";

export type PreviewProject = {
  slug: string;
  name: string;
  flow: CaseStudy["workflow"];
};

export function ProjectPreview({ project }: { project: PreviewProject }) {
  const [visited, setVisited] = useState(false);
  return (
    <details
      className="project-preview"
      onToggle={(event) => {
        if (event.currentTarget.open) setVisited(true);
      }}
    >
      <summary data-cursor="project">
        <Plus size={16} aria-hidden="true" /> Explore features
        <span className="sr-only"> for {project.name}</span>
      </summary>
      {visited && project.slug === "shreeji-furniture" && (
        <figure className="project-interior-detail">
          <Image
            src="/projects/shreeji-interior.webp"
            alt="Living room from the Shreeji Furniture public portfolio"
            width={605}
            height={606}
            sizes="(max-width: 700px) 85vw, 400px"
          />
          <figcaption>Living room from the public portfolio</figcaption>
        </figure>
      )}
      {visited && <Workflow flow={project.flow} compact />}
    </details>
  );
}

export function StudioProjectPreview({ projects }: { projects: PreviewProject[] }) {
  return (
    <div className="studio-projects">
      {projects.map((project) => (
        <article key={project.slug}>
          <h3>{project.name}</h3>
          <ProjectPreview project={project} />
          <Link className="text-link" href={`/projects/${project.slug}`}>
            View case study<span className="sr-only"> for {project.name}</span>{" "}
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </article>
      ))}
    </div>
  );
}
