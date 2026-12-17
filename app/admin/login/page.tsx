import { Notice } from "@/components/admin/page-header";
import { isAdmin } from "@/lib/admin/auth";
import { authConfigProblem } from "@/lib/admin/session";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginForm from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  if (await isAdmin()) redirect("/admin");
  const { next } = await searchParams;
  const problem = authConfigProblem();

  return (
    <main className="line-grid flex min-h-screen items-center justify-center px-5 py-16">
      <div className="drafted w-full max-w-sm bg-[var(--surface-solid)] p-7">
        <p className="section-kicker">Portfolio admin</p>
        <h1 className="display-title mt-3 text-3xl">Sign in</h1>
        {problem && (
          <div className="mt-6 -mb-4">
            <Notice tone="warning" title="The admin isn't set up yet">
              {problem} Set <code>ADMIN_PASSWORD</code> and a random <code>ADMIN_SESSION_SECRET</code> in <code>.env.local</code> (or
              your host&apos;s environment variables), then restart.
            </Notice>
          </div>
        )}
        <LoginForm next={typeof next === "string" ? next : "/admin"} disabled={problem !== null} />
      </div>
    </main>
  );
}
