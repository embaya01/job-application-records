import { ApplicationsTable } from "@/components/applications-table";
import { CsvImportDialog } from "@/components/csv-import-dialog";
import { DailyCountChart } from "@/components/daily-count-chart";
import { PasteBox } from "@/components/paste-box";
import { RemindersStrip } from "@/components/reminders-strip";
import { StatCard } from "@/components/stat-card";
import { TopNav } from "@/components/top-nav";
import {
  getCountThisWeek,
  getDailyCounts,
  getTotalCount,
  listDistinctSources,
  listDueReminders,
  searchApplications,
} from "@/lib/db/queries";
import type { Remote, Status } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;

function pickArray(input: string | string[] | undefined): string[] {
  if (Array.isArray(input)) return input;
  if (typeof input === "string") return [input];
  return [];
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const status = pickArray(sp.status) as Status[];
  const source = pickArray(sp.source);
  const remote = pickArray(sp.remote) as Remote[];
  const prefillUrl = typeof sp.addUrl === "string" ? sp.addUrl : undefined;

  const [rows, daily30, daily90, weekCount, totalCount, sources, dueReminders] =
    await Promise.all([
      searchApplications({ q, status, source, remote, limit: 100 }),
      getDailyCounts(30),
      getDailyCounts(90),
      getCountThisWeek(),
      getTotalCount(),
      listDistinctSources(),
      listDueReminders(),
    ]);

  const streak = computeStreak(daily30);
  const todayCount = daily30.at(-1)?.count ?? 0;
  const prevWeek = countInRange(daily30, -14, -7);
  const trend: "up" | "down" | "flat" =
    weekCount > prevWeek ? "up" : weekCount < prevWeek ? "down" : "flat";

  return (
    <>
      <TopNav />
      <main className="mx-auto w-full max-w-[1200px] px-6 py-8">
        <div className="mb-7">
          <h1 className="text-2xl font-semibold tracking-tight text-fg">Dashboard</h1>
          <p className="text-sm text-fg-muted mt-1">
            Track your applications, pace, and pipeline.
          </p>
        </div>

        <section className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <StatCard label="Total applications" value={totalCount} hint="all time" />
          <StatCard
            label="This week"
            value={weekCount}
            hint={`${prevWeek} prior week`}
            trend={trend}
          />
          <StatCard
            label="Today"
            value={todayCount}
            hint={
              todayCount === 0
                ? "no entries yet"
                : `${todayCount} ${todayCount === 1 ? "entry" : "entries"}`
            }
          />
          <StatCard
            label="Current streak"
            value={streak === 0 ? "—" : streak}
            hint={
              streak === 0
                ? "start one today"
                : `${streak === 1 ? "day" : "days"} in a row`
            }
          />
        </section>

        {dueReminders.length > 0 && (
          <div className="mb-6">
            <RemindersStrip reminders={dueReminders} />
          </div>
        )}

        <div className="mb-6 flex items-start gap-3">
          <div className="flex-1">
            <PasteBox prefillUrl={prefillUrl} />
          </div>
          <div className="pt-[1px]">
            <CsvImportDialog />
          </div>
        </div>

        <div className="mb-6">
          <DailyCountChart data30={daily30} data90={daily90} />
        </div>

        <ApplicationsTable rows={rows} sources={sources} totalCount={totalCount} />

        <footer className="mt-12 text-center text-xs text-fg-subtle font-mono">
          Records · single-user · Vercel Deployment Protection
        </footer>
      </main>
    </>
  );
}

function computeStreak(daily: { date: string; count: number }[]): number {
  let s = 0;
  for (let i = daily.length - 1; i >= 0; i--) {
    if (daily[i].count > 0) s++;
    else break;
  }
  return s;
}

function countInRange(
  daily: { date: string; count: number }[],
  startOffset: number,
  endOffset: number
): number {
  const start = daily.length + startOffset;
  const end = daily.length + endOffset;
  return daily
    .slice(Math.max(0, start), Math.max(0, end))
    .reduce((sum, d) => sum + d.count, 0);
}
