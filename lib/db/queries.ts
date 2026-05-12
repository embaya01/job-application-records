import { desc, eq, gte, sql } from "drizzle-orm";
import { db } from "./client";
import { applications, type Application } from "./schema";

export async function listRecent(limit = 50): Promise<Application[]> {
  return db
    .select()
    .from(applications)
    .orderBy(desc(applications.appliedAt))
    .limit(limit);
}

export async function getById(id: string): Promise<Application | undefined> {
  const rows = await db
    .select()
    .from(applications)
    .where(eq(applications.id, id))
    .limit(1);
  return rows[0];
}

export type DailyCount = { date: string; count: number };

/**
 * Returns one row per day for the past N days (inclusive of today), filling
 * zeros for days with no applications. The `date` field is an ISO yyyy-mm-dd.
 */
export async function getDailyCounts(days = 30): Promise<DailyCount[]> {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - (days - 1));

  const rows = await db
    .select({
      day: sql<string>`to_char(date_trunc('day', ${applications.appliedAt}), 'YYYY-MM-DD')`,
      count: sql<number>`count(*)::int`,
    })
    .from(applications)
    .where(gte(applications.appliedAt, since))
    .groupBy(sql`date_trunc('day', ${applications.appliedAt})`);

  const counts = new Map(rows.map((r) => [r.day, r.count]));
  const out: DailyCount[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(since);
    d.setUTCDate(d.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    out.push({ date: key, count: counts.get(key) ?? 0 });
  }
  return out;
}

export async function getTotalCount(): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(applications);
  return row?.count ?? 0;
}

export async function getCountThisWeek(): Promise<number> {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - 6);
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(applications)
    .where(gte(applications.appliedAt, since));
  return row?.count ?? 0;
}
