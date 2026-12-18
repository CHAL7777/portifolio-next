import type { Project } from "@/app/data/portfolio";
import { ArrowUpRight, Github, Lock } from "lucide-react";

/**
 * Live / Source links. Source only renders when a public repo exists; a
 * private repo gets a muted badge so the missing link reads as intentional.
 */
export default function ProjectLinks({
  project,
  className = "",
}: {
  project: Pick<Project, "title" | "liveUrl" | "sourceUrl" | "repoVisibility">;
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-center gap-x-6 gap-y-3 ${className}`}>
      {project.liveUrl && (
        <a
          href={project.liveUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rule-link"
          aria-label={`Open ${project.title} live site (opens in new tab)`}
        >
          Live site <ArrowUpRight size={13} aria-hidden="true" />
        </a>
      )}
      {project.sourceUrl && (
        <a
          href={project.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rule-link"
          aria-label={`${project.title} source on GitHub (opens in new tab)`}
        >
          <Github size={13} aria-hidden="true" /> Source
        </a>
      )}
      {!project.sourceUrl && project.repoVisibility === "private" && (
        <span className="meta-mono inline-flex items-center gap-1.5 rounded-[3px] border border-[var(--line)] px-2 py-1 text-[var(--muted)]">
          <Lock size={11} aria-hidden="true" /> Private repo
        </span>
      )}
    </div>
  );
}
