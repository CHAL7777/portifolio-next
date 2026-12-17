"use client";

import { saveSectionAction } from "@/app/admin/actions";
import type { ContentMode } from "@/lib/admin/config";
import type { AboutContent, Certificate, TimelineEntry } from "@/lib/content/schema";
import { FormSection, Repeater, StringList, TextArea, TextField } from "./fields";
import { FileField } from "./file-field";
import { DraftBanner, SaveBar } from "./save-bar";
import { useEditor } from "./use-editor";

export default function AboutEditor({ initial, version, mode }: { initial: AboutContent; version: string; mode: ContentMode }) {
  const editor = useEditor({ draftKey: "about", initial, version });
  const { value, set, err } = editor;
  const save = () => editor.save((data, v) => saveSectionAction("about", data, v));

  return (
    <>
      <DraftBanner draft={editor.restorable} onRestore={editor.restore} onDiscard={editor.discardDraft} />

      <FormSection title="Timeline" description="Experience, newest first.">
        <Repeater<TimelineEntry>
          label="Timeline entries"
          noun="entry"
          items={value.timeline}
          itemId={(i) => `timeline-${i}`}
          onChange={(timeline) => set(["timeline"], timeline)}
          error={err(["timeline"])}
          create={() => ({ period: "", title: "", organization: "", text: "" })}
          title={(t) => [t.title, t.organization].filter(Boolean).join(" — ")}
          render={(entry, i) => (
            <>
              <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
                <TextField label="Period" placeholder="2024 — now" value={entry.period} onChange={(v) => set(["timeline", i, "period"], v)} error={err(["timeline", i, "period"])} />
                <TextField label="Title" value={entry.title} onChange={(v) => set(["timeline", i, "title"], v)} error={err(["timeline", i, "title"])} />
              </div>
              <TextField label="Organization" value={entry.organization} onChange={(v) => set(["timeline", i, "organization"], v)} error={err(["timeline", i, "organization"])} />
              <TextArea label="Description" rows={2} value={entry.text} onChange={(v) => set(["timeline", i, "text"], v)} error={err(["timeline", i, "text"])} />
              <StringList
                label="Admin notes"
                noun="note"
                multiline
                hint="Only shown here and in Content health — but stored in the public repo."
                items={entry.adminNotes}
                onChange={(notes) => set(["timeline", i, "adminNotes"], notes.length > 0 ? notes : undefined)}
                itemError={(n) => err(["timeline", i, "adminNotes", n])}
              />
            </>
          )}
        />
      </FormSection>

      <FormSection title="Education">
        <TextField label="Degree" value={value.education.degree} onChange={(v) => set(["education", "degree"], v)} error={err(["education", "degree"])} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Institution" value={value.education.institution} onChange={(v) => set(["education", "institution"], v)} error={err(["education", "institution"])} />
          <TextField label="Period" value={value.education.period} onChange={(v) => set(["education", "period"], v)} error={err(["education", "period"])} />
        </div>
        <StringList
          label="Coursework"
          noun="course"
          items={value.education.coursework}
          onChange={(courses) => set(["education", "coursework"], courses)}
          error={err(["education", "coursework"])}
          itemError={(c) => err(["education", "coursework", c])}
        />
      </FormSection>

      <FormSection title="Certificates">
        <Repeater<Certificate>
          label="Certificates"
          noun="certificate"
          items={value.certificates}
          onChange={(certificates) => set(["certificates"], certificates)}
          error={err(["certificates"])}
          create={() => ({ title: "", issuer: "", year: String(new Date().getFullYear()), image: "" })}
          title={(c) => c.title}
          render={(cert, i) => (
            <>
              <TextField label="Title" value={cert.title} onChange={(v) => set(["certificates", i, "title"], v)} error={err(["certificates", i, "title"])} />
              <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
                <TextField label="Issuer" value={cert.issuer} onChange={(v) => set(["certificates", i, "issuer"], v)} error={err(["certificates", i, "issuer"])} />
                <TextField label="Year" value={cert.year} onChange={(v) => set(["certificates", i, "year"], v)} error={err(["certificates", i, "year"])} />
              </div>
              <FileField label="Image" target="image" mode={mode} value={cert.image} onChange={(v) => set(["certificates", i, "image"], v)} error={err(["certificates", i, "image"])} />
            </>
          )}
        />
      </FormSection>

      <SaveBar editor={editor} mode={mode} onSave={save} />
    </>
  );
}
