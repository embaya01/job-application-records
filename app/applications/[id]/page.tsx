import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { ApplicationEditor } from "@/components/application-editor";
import { JdSnapshot } from "@/components/jd-snapshot";
import { RemindersPanel } from "@/components/reminders-panel";
import { StatusPill } from "@/components/status-pill";
import { TopNav } from "@/components/top-nav";
import { getById, listRemindersForApplication } from "@/lib/db/queries";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [application, reminders] = await Promise.all([
    getById(id),
    listRemindersForApplication(id),
  ]);
  if (!application) notFound();

  return (
    <>
      <TopNav subtitle={application.company} />
      <main className="mx-auto w-full max-w-[1100px] px-6 py-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-fg-muted hover:text-fg transition-colors mb-6"
        >
          <ArrowLeft className="size-3.5" />
          Back to dashboard
        </Link>

        <header className="surface-card p-6 mb-6">
          <div className="flex items-start justify-between gap-6 flex-wrap">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-2">
                <StatusPill status={application.status} />
                <span className="text-xs text-fg-subtle font-mono">
                  · {application.source ?? "unknown"} · {formatDate(application.appliedAt)}
                </span>
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-fg">
                {application.title}
              </h1>
              <p className="text-fg-muted mt-1">at {application.company}</p>
              {application.location && (
                <p className="text-sm text-fg-subtle mt-1">
                  {application.location}
                  {application.remote && ` · ${application.remote}`}
                </p>
              )}
              <a
                href={application.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 mt-4 text-xs font-mono text-fg-muted hover:text-fg transition-colors"
              >
                {prettyUrl(application.url)}
                <ExternalLink className="size-3" />
              </a>
            </div>

            {(application.salaryMin || application.salaryMax) && (
              <div className="text-right">
                <p className="text-[11px] uppercase tracking-[0.08em] text-fg-subtle font-medium mb-1">
                  Compensation
                </p>
                <p className="text-lg font-medium tabular text-fg">
                  {formatSalary(
                    application.salaryMin,
                    application.salaryMax,
                    application.salaryCurrency
                  )}
                </p>
              </div>
            )}
          </div>
        </header>

        {application.jobDescription && (
          <div className="mb-6">
            <JdSnapshot text={application.jobDescription} />
          </div>
        )}

        <ApplicationEditor application={application} reminders={reminders} />
      </main>
    </>
  );
}

function prettyUrl(url: string) {
  try {
    const u = new URL(url);
    return `${u.hostname}${u.pathname}`.slice(0, 80);
  } catch {
    return url;
  }
}

function formatSalary(min?: number | null, max?: number | null, currency?: string | null) {
  const cur = currency ?? "USD";
  const fmt = (n: number) =>
    n >= 1000 ? `${cur} ${Math.round(n / 1000)}k` : `${cur} ${n}`;
  if (min && max) return `${fmt(min)} – ${fmt(max)}`;
  if (max) return `up to ${fmt(max)}`;
  if (min) return `from ${fmt(min)}`;
  return "—";
}
