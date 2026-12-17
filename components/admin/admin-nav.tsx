"use client";

import { Activity, BookUser, FolderKanban, Inbox, LayoutDashboard, Layers, UserRound, Wrench } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const groups = [
  {
    label: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", Icon: LayoutDashboard },
      { href: "/admin/messages", label: "Messages", Icon: Inbox },
      { href: "/admin/health", label: "Content health", Icon: Activity },
    ],
  },
  {
    label: "Content",
    items: [
      { href: "/admin/profile", label: "Profile", Icon: UserRound },
      { href: "/admin/projects", label: "Projects", Icon: FolderKanban },
      { href: "/admin/skills", label: "Skills", Icon: Layers },
      { href: "/admin/engineering", label: "Engineering", Icon: Wrench },
      { href: "/admin/about", label: "About", Icon: BookUser },
    ],
  },
];

export default function AdminNav() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <nav aria-label="Admin" className="flex gap-6 overflow-x-auto lg:flex-col lg:overflow-visible">
      {groups.map((group) => (
        <div key={group.label} className="flex shrink-0 gap-1 lg:flex-col">
          <p className="meta-mono hidden px-3 pb-2 lg:block">{group.label}</p>
          {group.items.map(({ href, label, Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex shrink-0 items-center gap-2.5 rounded-[3px] px-3 py-2 text-sm transition-colors ${
                  active ? "bg-[var(--surface-strong)] text-[var(--ink)]" : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                <Icon size={15} className={active ? "text-[var(--accent)]" : ""} aria-hidden="true" />
                {label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
