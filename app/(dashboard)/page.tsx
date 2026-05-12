import { ApplicationsTable } from "@/components/applications-table";
import { DailyCountChart } from "@/components/daily-count-chart";
import { PasteBox } from "@/components/paste-box";
import { StatCard } from "@/components/stat-card";
import { TopNav } from "@/components/top-nav";
import {
  getCountThisWeek,
  getDailyCounts,
  getTotalCount,
  listRecent,
} from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [rows, daily30, daily90, weekCount, totalCount] = await Promise.all([
    listRecent(50),
    getDailyCounts(30),
    getDailyCounts(90),
    getCountThisWeek(),
    getTotalCount(),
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
          <StatCard
            label="Total applications"
            value={totalCount}
            hint="all time"
          />
          <StatCard
            label="This week"
            value={weekCount}
            hint={`${prevWeek} prior week`}
            trend={trend}
          />
          <StatCard
            label="Today"
            value={todayCount}
            hint={todayCount === 0 ? "no entries yet" : `${todayCount} ${todayCount === 1 ? "entry" : "entries"}`}
          />
          <StatCard
            label="Current streak"
            value={streak === 0 ? "—" : streak}
            hint={streak === 0 ? "start one today" : `${streak === 1 ? "day" : "days"} in a row`}
          />
        </section>

        <div className="mb-6">
          <PasteBox />
        </div>

        <div className="mb-6">
          <DailyCountChart data30={daily30} data90={daily90} />
        </div>

        <ApplicationsTable rows={rows} />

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
