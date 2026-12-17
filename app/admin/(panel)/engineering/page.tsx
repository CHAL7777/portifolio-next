import EngineeringEditor from "@/components/admin/engineering-editor";
import { Notice, PageHeader } from "@/components/admin/page-header";
import { requireAdmin } from "@/lib/admin/auth";
import { tryLoadSection } from "@/lib/admin/content-store";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Engineering" };

export default async function EngineeringPage() {
  await requireAdmin();
  const loaded = await tryLoadSection("engineering");
  return (
    <>
      <PageHeader kicker="Content" title="Engineering" description="What you do beyond the UI, each claim backed by a link." />
      {loaded.ok ? (
        <EngineeringEditor initial={loaded.data} version={loaded.version} mode={loaded.mode} />
      ) : (
        <Notice tone="error" title="Couldn't load content/engineering.json">
          {loaded.error}
        </Notice>
      )}
    </>
  );
}
