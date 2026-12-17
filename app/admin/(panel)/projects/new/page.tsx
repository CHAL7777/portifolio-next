import { Notice, PageHeader } from "@/components/admin/page-header";
import ProjectEditor from "@/components/admin/project-editor";
import { requireAdmin } from "@/lib/admin/auth";
import { tryLoadSection } from "@/lib/admin/content-store";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "New project" };

export default async function NewProjectPage() {
  await requireAdmin();
  const loaded = await tryLoadSection("projects");

  return (
    <>
      <PageHeader
        kicker="Project"
        title="New project"
        description="Every field is required except the source link, “What broke”, and metric values — it goes live as soon as you save. Your progress is kept in this browser until then."
        actions={
          <Link href="/admin/projects" className="rule-link">
            <ArrowLeft size={12} aria-hidden="true" /> All projects
          </Link>
        }
      />
      {loaded.ok ? (
        <ProjectEditor initial={null} originalSlug={null} version={loaded.version} mode={loaded.mode} />
      ) : (
        <Notice tone="error" title="Couldn't load content/projects.json">
          {loaded.error}
        </Notice>
      )}
    </>
  );
}
