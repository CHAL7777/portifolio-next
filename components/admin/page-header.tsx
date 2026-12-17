import { AlertTriangle, Info, XCircle } from "lucide-react";
import type { ReactNode } from "react";

export function PageHeader({
  kicker,
  title,
  description,
  actions,
}: {
  kicker: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <p className="section-kicker">{kicker}</p>
        <h1 className="display-title mt-3 text-3xl sm:text-4xl">{title}</h1>
        {description && <p className="body-copy mt-3 text-sm">{description}</p>}
      </div>
      {actions}
    </header>
  );
}

const tones = {
  info: { Icon: Info, border: "border-[var(--line-strong)]", icon: "text-[var(--blueprint)]" },
  warning: { Icon: AlertTriangle, border: "border-[var(--accent-2)]", icon: "text-[var(--accent-2)]" },
  error: { Icon: XCircle, border: "border-[var(--danger)]", icon: "text-[var(--danger)]" },
};

export function Notice({ tone = "info", title, children }: { tone?: keyof typeof tones; title: string; children?: ReactNode }) {
  const { Icon, border, icon } = tones[tone];
  return (
    <div role={tone === "error" ? "alert" : undefined} className={`mb-8 flex gap-3 rounded-[4px] border ${border} bg-[var(--surface)] px-4 py-3`}>
      <Icon size={16} className={`mt-0.5 shrink-0 ${icon}`} aria-hidden="true" />
      <div className="min-w-0 text-sm">
        <p className="font-medium text-[var(--ink)]">{title}</p>
        {children && <div className="mt-1 leading-relaxed text-[var(--muted)] [&_code]:font-mono [&_code]:text-[0.8rem] [&_code]:text-[var(--ink-soft)]">{children}</div>}
      </div>
    </div>
  );
}
