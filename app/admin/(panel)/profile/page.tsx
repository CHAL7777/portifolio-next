import { Notice, PageHeader } from "@/components/admin/page-header";
import ProfileEditor from "@/components/admin/profile-editor";
import { requireAdmin } from "@/lib/admin/auth";
import { tryLoadSection } from "@/lib/admin/content-store";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  await requireAdmin();
  const loaded = await tryLoadSection("profile");
  return (
    <>
      <PageHeader kicker="Content" title="Profile" description="Your name, pitch, contact details, links, and resume." />
      {loaded.ok ? (
        <ProfileEditor initial={loaded.data} version={loaded.version} mode={loaded.mode} />
      ) : (
        <Notice tone="error" title="Couldn't load content/profile.json">
          {loaded.error}
        </Notice>
      )}
    </>
  );
}
