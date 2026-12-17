import { Notice, PageHeader } from "@/components/admin/page-header";
import ProjectList from "@/components/admin/project-list";
import { requireAdmin } from "@/lib/admin/auth";
import { tryLoadSection } from "@/lib/admin/content-store";
import { projectHealth } from "@/lib/admin/health";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage() {
  await requireAdmin();
  const loaded = await tryLoadSection("projects");

  return (
    <>
      <PageHeader
        kicker="Content"
        title="Projects"
        description="Case studies, in the order they appear. Star the ones that get the large cards."
        actions={
          <Link href="/admin/projects/new" className="button-base button-primary">
            <Plus size={14} aria-hidden="true" /> New project
          </Link>
        }
      />
      {loaded.ok ? (
        <ProjectList
          version={loaded.version}
          mode={loaded.mode}
          rows={loaded.data.projects.map((p) => ({
            slug: p.slug,
            title: p.title,
            category: p.category,
            year: p.year,
            status: p.status,
            featured: p.featured === true,
            openItems: projectHealth(p).filter((i) => i.kind !== "note").length,
          }))}
        />
      ) : (
        <Notice tone="error" title="Couldn't load content/projects.json">
          {loaded.error}
        </Notice>
      )}
    </>
  );
}
