import "server-only";

import skillsJson from "@/content/skills.json";
import { skillIcons } from "@/lib/content/icons";
import { parseSection } from "@/lib/content/parse";
import type { IconType } from "react-icons";

export type Skill = { name: string; Icon?: IconType };
export type SkillGroup = { title: string; note: string; skills: Skill[] };

export const skillGroups: SkillGroup[] = parseSection("skills", skillsJson).groups.map((group) => ({
  title: group.title,
  note: group.note,
  skills: group.skills.map(({ name, icon }) => (icon ? { name, Icon: skillIcons[icon] } : { name })),
}));
