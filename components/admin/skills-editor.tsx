"use client";

import { saveSectionAction } from "@/app/admin/actions";
import type { ContentMode } from "@/lib/admin/config";
import { skillIcons } from "@/lib/content/icons";
import { skillIconNames } from "@/lib/content/icon-names";
import type { SectionContent, SkillContent, SkillGroupContent } from "@/lib/content/schema";
import { FormSection, Repeater, SelectField, TextArea, TextField } from "./fields";
import { DraftBanner, SaveBar } from "./save-bar";
import { useEditor } from "./use-editor";

const iconOptions = [
  { value: "", label: "No icon (dot)" },
  ...skillIconNames.map((name) => ({ value: name, label: name.replace(/^(Si|Fa)/, "").replace("dotjs", ".js") })),
];

function IconPreview({ name }: { name?: string }) {
  const Icon = name ? skillIcons[name as keyof typeof skillIcons] : undefined;
  return (
    <span className="flex h-[2.4rem] w-8 shrink-0 items-center justify-center text-[var(--muted)]" aria-hidden="true">
      {Icon ? <Icon size={16} /> : <span className="h-1.5 w-1.5 rounded-full bg-[var(--muted)]" />}
    </span>
  );
}

export default function SkillsEditor({ initial, version, mode }: { initial: SectionContent<"skills">; version: string; mode: ContentMode }) {
  const editor = useEditor({ draftKey: "skills", initial, version });
  const { value, set, err } = editor;
  const save = () => editor.save((data, v) => saveSectionAction("skills", data, v));

  return (
    <>
      <DraftBanner draft={editor.restorable} onRestore={editor.restore} onDiscard={editor.discardDraft} />

      <FormSection title="Skill groups" description="Shown as columns in the Stack section, in this order. No proficiency levels, on purpose.">
        <Repeater<SkillGroupContent>
          label="Groups"
          noun="group"
          items={value.groups}
          onChange={(groups) => set(["groups"], groups)}
          error={err(["groups"])}
          create={() => ({ title: "", note: "", skills: [{ name: "" }] })}
          title={(g) => g.title}
          render={(group, g) => (
            <>
              <TextField label="Title" value={group.title} onChange={(v) => set(["groups", g, "title"], v)} error={err(["groups", g, "title"])} />
              <TextArea label="Note" rows={2} value={group.note} onChange={(v) => set(["groups", g, "note"], v)} error={err(["groups", g, "note"])} />
              <Repeater<SkillContent>
                label="Skills"
                noun="skill"
                compact
                items={group.skills}
                onChange={(skills) => set(["groups", g, "skills"], skills)}
                error={err(["groups", g, "skills"])}
                create={() => ({ name: "" })}
                render={(skill, s) => (
                  <>
                    <TextField
                      label={`Skill ${s + 1} name`}
                      hideLabel
                      placeholder="Skill"
                      value={skill.name}
                      onChange={(v) => set(["groups", g, "skills", s, "name"], v)}
                      error={err(["groups", g, "skills", s, "name"])}
                    />
                    <div className="flex items-start gap-1">
                      <IconPreview name={skill.icon} />
                      <SelectField
                        label={`Skill ${s + 1} icon`}
                        hideLabel
                        className="flex-1"
                        value={skill.icon ?? ""}
                        options={iconOptions}
                        onChange={(v) => set(["groups", g, "skills", s, "icon"], v || undefined)}
                        error={err(["groups", g, "skills", s, "icon"])}
                      />
                    </div>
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
