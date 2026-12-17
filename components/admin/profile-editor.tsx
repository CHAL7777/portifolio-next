"use client";

import { saveSectionAction } from "@/app/admin/actions";
import type { ContentMode } from "@/lib/admin/config";
import type { ProfileContent } from "@/lib/content/schema";
import { Checkbox, FormSection, SelectField, TextArea, TextField } from "./fields";
import { FileField } from "./file-field";
import { DraftBanner, SaveBar } from "./save-bar";
import { useEditor } from "./use-editor";

export default function ProfileEditor({
  initial,
  version,
  mode,
  projects,
}: {
  initial: ProfileContent;
  version: string;
  mode: ContentMode;
  /** For the ribbon's "point at a project" shortcut. */
  projects: Array<{ slug: string; title: string }>;
}) {
  const editor = useEditor({ draftKey: "profile", initial, version });
  const { value: p, set, err } = editor;
  const save = () => editor.save((data, v) => saveSectionAction("profile", data, v));

  return (
    <>
      <DraftBanner draft={editor.restorable} onRestore={editor.restore} onDiscard={editor.discardDraft} />

      <FormSection
        id="announcement"
        title="Announcement ribbon"
        description="The thin bar above the navbar on every public page. Use it for your latest project, a new role, or availability."
      >
        <Checkbox
          label="Show the ribbon"
          checked={p.announcement?.enabled === true}
          onChange={(on) =>
            set(["announcement"], p.announcement ? { ...p.announcement, enabled: on } : { enabled: on, label: "New", text: "", href: "" })
          }
        />
        {p.announcement && (
          <>
            <SelectField
              label="Point at a project"
              value=""
              hint="Fills in the text and link below. You can still edit them."
              options={[
                { value: "", label: "Choose a project…" },
                ...projects.map((proj) => ({ value: proj.slug, label: proj.title })),
              ]}
              onChange={(slug) => {
                const proj = projects.find((x) => x.slug === slug);
                if (!proj) return;
                set(["announcement", "text"], `${proj.title} — read the case study`);
                set(["announcement", "href"], `/work/${proj.slug}`);
              }}
            />
            <div className="grid gap-5 sm:grid-cols-[8rem_1fr]">
              <TextField
                label="Badge"
                placeholder="New"
                value={p.announcement.label}
                onChange={(v) => set(["announcement", "label"], v)}
                error={err(["announcement", "label"])}
              />
              <TextField
                label="Text"
                value={p.announcement.text}
                onChange={(v) => set(["announcement", "text"], v)}
                error={err(["announcement", "text"])}
              />
            </div>
            <TextField
              label="Link"
              mono
              placeholder="/work/slug or https://…"
              value={p.announcement.href}
              onChange={(v) => set(["announcement", "href"], v)}
              error={err(["announcement", "href"])}
              hint="The ribbon hides itself on the page it links to."
            />
          </>
        )}
      </FormSection>

      <FormSection title="Identity" description="Shown in the hero, navigation, footer, and search results.">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Full name" value={p.name} onChange={(v) => set(["name"], v)} error={err(["name"])} />
          <TextField label="Short name" value={p.shortName} onChange={(v) => set(["shortName"], v)} error={err(["shortName"])} />
        </div>
        <TextField label="Role" value={p.role} onChange={(v) => set(["role"], v)} error={err(["role"])} />
        <TextArea label="Tagline" rows={3} value={p.tagline} onChange={(v) => set(["tagline"], v)} error={err(["tagline"])} hint="The one-paragraph pitch under your name." />
        <TextField label="Availability" value={p.availability} onChange={(v) => set(["availability"], v)} error={err(["availability"])} />
        <FileField
          label="Portrait"
          target="image"
          mode={mode}
          value={p.avatar}
          onChange={(v) => set(["avatar"], v)}
          error={err(["avatar"])}
          hint="Square works best. Used in the About section and structured data."
        />
      </FormSection>

      <FormSection title="Contact" description="Where people reach you. The email also becomes the mailto: link.">
        <TextField label="Email" type="email" value={p.email} onChange={(v) => set(["email"], v)} error={err(["email"])} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Location" value={p.location} onChange={(v) => set(["location"], v)} error={err(["location"])} />
          <TextField label="Timezone" value={p.timezone} onChange={(v) => set(["timezone"], v)} error={err(["timezone"])} />
        </div>
      </FormSection>

      <FormSection title="Links">
        <TextField label="GitHub username" mono value={p.githubUsername} onChange={(v) => set(["githubUsername"], v)} error={err(["githubUsername"])} hint="Drives the Open source section." />
        <TextField label="GitHub URL" type="url" mono value={p.links.github} onChange={(v) => set(["links", "github"], v)} error={err(["links", "github"])} />
        <TextField label="LinkedIn URL" type="url" mono value={p.links.linkedin} onChange={(v) => set(["links", "linkedin"], v)} error={err(["links", "linkedin"])} />
        <TextField label="Telegram URL" type="url" mono value={p.links.telegram} onChange={(v) => set(["links", "telegram"], v)} error={err(["links", "telegram"])} />
      </FormSection>

      <FormSection title="Resume" description="Replacing the PDF keeps the same /resume.pdf address, so links you've already shared keep working.">
        <FileField label="Resume PDF" target="resume" mode={mode} value={p.resumeUrl} onChange={(v) => set(["resumeUrl"], v)} error={err(["resumeUrl"])} />
      </FormSection>

      <SaveBar editor={editor} mode={mode} onSave={save} />
    </>
  );
}
