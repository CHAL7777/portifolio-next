# Chala Gobena Portfolio

Modern software developer portfolio built with Next.js 16, React 19, TypeScript, Tailwind CSS 4, Framer Motion, and a FastAPI contact backend scaffold.

## Features

- Responsive one-page portfolio with dark and light mode
- Recruiter-focused hero, projects, skills, experience, education, certifications, achievements, GitHub, testimonials, blog, resume preview, and contact sections
- Project search and category filtering
- Animated typing text, counters, reveal motion, scroll progress, and back-to-top button
- SEO metadata, Open Graph, Twitter card, robots, sitemap, and JSON-LD structured data
- Contact form that saves to an admin inbox, with an optional webhook and FastAPI backend
- Password-protected admin panel for content, uploads, messages, and content health (see below)
- Custom loading state and 404 page

## Tech Stack

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS 4
- Framer Motion
- Lucide React
- React Icons
- FastAPI contact service

## Project Structure

```text
content/                 ← all portfolio copy, as JSON (edited from /admin or by hand)
  profile.json  projects.json  skills.json  engineering.json  about.json
app/
  admin/                 ← the admin panel (/admin)
  api/contact/route.ts   ← contact form → inbox (+ optional webhook)
  data/                  ← typed, build-time-validated views of /content
  sections/  work/[slug]/  layout.tsx  page.tsx  globals.css
components/
  admin/                 ← admin editors and form fields
lib/
  content/               ← content schema (zod) and skill icons
  admin/                 ← auth, GitHub commits, uploads, inbox, health checks
proxy.ts                 ← redirects signed-out visitors away from /admin
backend/                 ← optional FastAPI contact service
public/  docs/
```

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Admin panel

`/admin` lets you edit the site without touching code:

- **Content**: profile, projects (case studies), skills, engineering areas, timeline, education, certificates. Projects can be added, reordered, featured, and deleted.
- **Uploads**: screenshots and certificate images go to `public/uploads/`; replacing the resume keeps the `/resume.pdf` address.
- **Messages**: every contact-form submission lands in an inbox (read / unread / archive / delete).
- **Content health**: unmeasured metrics, unwritten "What broke" sections, claims without links, and your admin notes.
- **Announcement ribbon**: the thin bar above the navbar (Profile → Announcement ribbon). Point it at your latest project, change the text, or switch it off.

### How saving works

The copy lives in `content/*.json`. In production, **every save is a git commit** to your repo through the GitHub API, and Vercel redeploys in about a minute. Nothing else to host, and every edit is in git history.

- Content is validated on save *and* at build time. If an invalid file ever reaches the repo, the build fails and Vercel keeps serving the previous deployment.
- Each save carries the version it was based on, so two tabs can't silently overwrite each other.
- The admin commits to your production branch, so run `git pull` before pushing local work.
- Admin notes are never rendered on the site, but they live in the repo, which is public.

In local development without a GitHub token, saves are written straight to `content/` on disk (review them with `git diff`, commit yourself), and messages go to `.data/messages.json` (gitignored).

### Setup

Copy `.env.example` to `.env.local` for development, or set the same variables in Vercel → Settings → Environment Variables.

| Variable | Needed for | Notes |
| --- | --- | --- |
| `ADMIN_PASSWORD` | signing in | Long and random. Without it the admin stays locked. |
| `ADMIN_SESSION_SECRET` | signing in | 32+ characters, e.g. `openssl rand -base64 48`. Changing it (or the password) signs everyone out. |
| `ADMIN_GITHUB_TOKEN` | saving in production | [Fine-grained token](https://github.com/settings/personal-access-tokens/new): only this repository, **Contents: Read and write**. Without it, production is read-only. |
| `ADMIN_GITHUB_REPO` / `ADMIN_GITHUB_BRANCH` | saving | `owner/repo` (optional on Vercel) and the production branch (default `main`). |
| `DATABASE_URL` | the inbox in production | Any Postgres: Supabase (use the pooled connection string), Neon, Vercel Postgres. The table is created on first use, with row-level security on. |
| `CONTACT_WEBHOOK_URL` | optional | Also forward each message to Slack, Discord, Zapier… |

Then open `/admin` and sign in. After that, an **Admin** button appears in the site's navbar, but only in browsers where you've signed in; visitors never see it.

## Contact Backend

The frontend posts to `NEXT_PUBLIC_CONTACT_ENDPOINT` when configured. Without that variable, it uses the local Next.js route at `/api/contact`.

Run the FastAPI backend:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Then set:

```bash
NEXT_PUBLIC_CONTACT_ENDPOINT=http://localhost:8000/api/contact
```

Configure production SMTP values from `backend/.env.example`.

## Production Environment

Set these variables for best SEO and contact behavior:

```bash
NEXT_PUBLIC_SITE_URL=https://your-domain.com
NEXT_PUBLIC_CONTACT_ENDPOINT=https://your-contact-api.com/api/contact
CONTACT_WEBHOOK_URL=https://optional-webhook.example.com
```

## Verification

```bash
npm run lint
npm run build
```

See [docs/portfolio-strategy.md](docs/portfolio-strategy.md) for design, content, SEO, architecture, and deployment notes.
