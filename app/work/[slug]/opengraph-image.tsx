import { getProject, profile, projects, siteUrl } from "@/app/data/portfolio";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";

/* Share image for each case study (LinkedIn, Telegram, X…): title, summary,
   role, and the project's screenshot, in the site's colours. Built at deploy. */

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return projects.map((p) => ({ slug: p.slug }));
}

// Static alt: generateImageMetadata would make these render on first request instead
// of at build, where the screenshot under public/ isn't readable on Vercel.
export const alt = `Case study by ${profile.name}`;

/** The screenshot as a data URL. Satori reads PNG and JPEG; anything else is skipped. */
async function screenshot(image: string) {
  const ext = path.extname(image).toLowerCase();
  const mime = ext === ".png" ? "image/png" : ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : null;
  if (!mime) return null;
  try {
    const bytes = await readFile(path.join(process.cwd(), "public", image));
    return `data:${mime};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

export default async function CaseStudyImage({ params }: { params: Promise<Params> }) {
  const project = getProject((await params).slug);
  if (!project) return new ImageResponse(<div style={{ display: "flex", width: "100%", height: "100%", background: "#0a0b0d" }} />, size);

  const index = projects.findIndex((p) => p.slug === project.slug) + 1;
  const shot = await screenshot(project.image);
  const host = siteUrl.replace(/^https?:\/\//, "");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#0a0b0d",
          color: "#f4f2ed",
          fontFamily: "sans-serif",
          backgroundImage:
            "linear-gradient(rgba(244,242,237,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(244,242,237,0.045) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: shot ? 600 : 1200, padding: "64px 56px 56px 64px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 18, letterSpacing: 3, color: "#8b8b85" }}>
            <span style={{ color: "#ff4a1c" }}>{String(index).padStart(2, "0")}</span>
            <span>CASE STUDY · {project.category.toUpperCase()} · {project.year}</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <div style={{ display: "flex", width: 56, height: 6, background: project.accent }} />
            <div style={{ fontSize: project.title.length > 26 ? 54 : 64, fontWeight: 700, letterSpacing: -2, lineHeight: 1.02 }}>{project.title}</div>
            <div style={{ fontSize: 24, lineHeight: 1.4, color: "#b6b5af" }}>{clip(project.summary, 125)}</div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 19, letterSpacing: 2, color: "#8b8b85" }}>
            <span>{profile.name.toUpperCase()} · {project.role.toUpperCase()}</span>
          </div>
        </div>
        {shot && (
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 600, padding: "56px 56px 56px 0" }}>
            <div style={{ display: "flex", flexDirection: "column", borderRadius: 10, overflow: "hidden", border: "1px solid rgba(244,242,237,0.16)", boxShadow: "0 30px 80px rgba(0,0,0,0.6)" }}>
              <div style={{ display: "flex", height: 6, background: project.accent }} />
              <img src={shot} alt="" width={544} height={340} style={{ objectFit: "cover", objectPosition: "top" }} />
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 18, fontSize: 18, letterSpacing: 2, color: "#8b8b85" }}>
              {host}/work/{project.slug}
            </div>
          </div>
        )}
      </div>
    ),
    size,
  );
}
