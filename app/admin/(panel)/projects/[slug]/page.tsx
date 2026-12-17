import { Notice, PageHeader } from "@/components/admin/page-header";
import ProjectEditor from "@/components/admin/project-editor";
import { requireAdmin } from "@/lib/admin/auth";
import { tryLoadSection } from "@/lib/admin/content-store";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  return { title: `Edit ${(await params).slug}` };
}

const back = (
  <Link href="/admin/projects" className="rule-link">
    <ArrowLeft size={12} aria-hidden="true" /> All projects
  </Link>
);

export default async function EditProjectPage({ params }: { params: Promise<Params> }) {
  await requireAdmin();
  const { slug } = await params;
  const loaded = await tryLoadSection("projects");

  if (!loaded.ok) {
    return (
      <>
        <PageHeader kicker="Project" title={slug} actions={back} />
        <Notice tone="error" title="Couldn't load content/projects.json">
          {loaded.error}
        </Notice>
      </>
    );
  }

  const project = loaded.data.projects.find((p) => p.slug === slug);
  if (!project) notFound();

  return (
    <>
      <PageHeader kicker="Project" title={project.title} actions={back} />
      <ProjectEditor key={slug} initial={project} originalSlug={slug} version={loaded.version} mode={loaded.mode} />
    </>
  );
}
