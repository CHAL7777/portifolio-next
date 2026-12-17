import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function AdminNotFound() {
  return (
    <div className="pb-16">
      <p className="section-kicker">404</p>
      <h1 className="display-title mt-3 text-3xl sm:text-4xl">Nothing here.</h1>
      <p className="body-copy mt-3 text-sm">It may have been renamed or deleted.</p>
      <p className="mt-8 flex flex-wrap gap-6">
        <Link href="/admin/projects" className="rule-link">
          <ArrowLeft size={12} aria-hidden="true" /> All projects
        </Link>
        <Link href="/admin" className="rule-link">
          Dashboard
        </Link>
      </p>
    </div>
  );
}
