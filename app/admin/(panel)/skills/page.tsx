import { Notice, PageHeader } from "@/components/admin/page-header";
import SkillsEditor from "@/components/admin/skills-editor";
import { requireAdmin } from "@/lib/admin/auth";
import { tryLoadSection } from "@/lib/admin/content-store";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Skills" };

export default async function SkillsPage() {
  await requireAdmin();
  const loaded = await tryLoadSection("skills");
  return (
    <>
      <PageHeader kicker="Content" title="Skills" description="The Stack section: tools grouped by where they sit." />
      {loaded.ok ? (
        <SkillsEditor initial={loaded.data} version={loaded.version} mode={loaded.mode} />
      ) : (
        <Notice tone="error" title="Couldn't load content/skills.json">
          {loaded.error}
        </Notice>
      )}
    </>
  );
}
