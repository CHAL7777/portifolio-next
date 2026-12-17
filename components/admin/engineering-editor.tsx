"use client";

import { saveSectionAction } from "@/app/admin/actions";
import type { ContentMode } from "@/lib/admin/config";
import type { EngineeringArea, EvidenceRef, SectionContent } from "@/lib/content/schema";
import { FormSection, Repeater, TextArea, TextField } from "./fields";
import { DraftBanner, SaveBar } from "./save-bar";
import { useEditor } from "./use-editor";

export default function EngineeringEditor({
  initial,
  version,
  mode,
}: {
  initial: SectionContent<"engineering">;
  version: string;
  mode: ContentMode;
}) {
  const editor = useEditor({ draftKey: "engineering", initial, version });
  const { value, set, err } = editor;
  const save = () => editor.save((data, v) => saveSectionAction("engineering", data, v));

  return (
    <>
      <DraftBanner draft={editor.restorable} onRestore={editor.restore} onDiscard={editor.discardDraft} />

      <FormSection
        title="Areas"
        description={
          <>
            Each claim needs evidence: a case study (<code className="font-mono">/work/slug</code>), a repo URL, or a section
            (<code className="font-mono">/#work</code>). Leave the link empty for plain text.
          </>
        }
      >
        <Repeater<EngineeringArea>
          label="Engineering areas"
          noun="area"
          items={value.areas}
          itemId={(i) => `area-${i}`}
          onChange={(areas) => set(["areas"], areas)}
          error={err(["areas"])}
          create={() => ({ title: "", text: "", evidence: [] })}
          title={(a) => a.title}
          render={(area, a) => (
            <>
              <TextField label="Title" value={area.title} onChange={(v) => set(["areas", a, "title"], v)} error={err(["areas", a, "title"])} />
              <TextArea label="What you do" rows={2} value={area.text} onChange={(v) => set(["areas", a, "text"], v)} error={err(["areas", a, "text"])} />
              <Repeater<EvidenceRef>
                label="Seen in"
                noun="evidence link"
                compact
                items={area.evidence}
                onChange={(evidence) => set(["areas", a, "evidence"], evidence)}
                error={err(["areas", a, "evidence"])}
                create={() => ({ label: "" })}
                render={(ref, r) => (
                  <>
                    <TextField
                      label={`Evidence ${r + 1} label`}
                      hideLabel
                      placeholder="Label"
                      value={ref.label}
                      onChange={(v) => set(["areas", a, "evidence", r, "label"], v)}
                      error={err(["areas", a, "evidence", r, "label"])}
                    />
                    <TextField
                      label={`Evidence ${r + 1} link`}
                      hideLabel
                      mono
                      placeholder="/work/slug or https://…"
                      value={ref.href}
                      onChange={(v) => set(["areas", a, "evidence", r, "href"], v || undefined)}
                      error={err(["areas", a, "evidence", r, "href"])}
                    />
                  </>
                )}
              />
            </>
          )}
        />
      </FormSection>

      <SaveBar editor={editor} mode={mode} onSave={save} />
    </>
  );
}
