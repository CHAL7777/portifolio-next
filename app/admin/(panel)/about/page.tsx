import AboutEditor from "@/components/admin/about-editor";
import { Notice, PageHeader } from "@/components/admin/page-header";
import { requireAdmin } from "@/lib/admin/auth";
import { tryLoadSection } from "@/lib/admin/content-store";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "About" };

export default async function AboutPage() {
  await requireAdmin();
  const loaded = await tryLoadSection("about");
  return (
    <>
      <PageHeader kicker="Content" title="About" description="Timeline, education, and certificates." />
      {loaded.ok ? (
        <AboutEditor initial={loaded.data} version={loaded.version} mode={loaded.mode} />
      ) : (
        <Notice tone="error" title="Couldn't load content/about.json">
          {loaded.error}
        </Notice>
      )}
    </>
  );
}
