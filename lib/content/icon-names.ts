/* Zod-free on purpose: the admin's skills editor imports this in the browser. */

/**
 * Icons the admin can pick for a skill. Each name is an export of
 * react-icons; lib/content/icons.ts maps it to the component and the
 * compiler checks that every name here has one.
 */
export const skillIconNames = [
  "SiReact",
  "SiNextdotjs",
  "SiTypescript",
  "SiJavascript",
  "SiTailwindcss",
  "SiFramer",
  "SiHtml5",
  "SiCss3",
  "SiRedux",
  "SiVite",
  "SiNodedotjs",
  "SiExpress",
  "SiFastapi",
  "SiPython",
  "SiDjango",
  "FaJava",
  "SiPhp",
  "SiLaravel",
  "SiGraphql",
  "SiPostgresql",
  "SiMysql",
  "SiMongodb",
  "SiPrisma",
  "SiSupabase",
  "SiFirebase",
  "SiRedis",
  "SiDocker",
  "SiGit",
  "SiGithub",
  "SiFigma",
  "SiVercel",
  "SiNetlify",
  "SiLinux",
  "SiJest",
  "SiOpenai",
] as const;

export type SkillIconName = (typeof skillIconNames)[number];
