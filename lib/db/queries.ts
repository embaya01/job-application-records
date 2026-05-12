import { and, asc, desc, eq, gte, ilike, inArray, isNull, or, sql } from "drizzle-orm";
import { db } from "./client";
import {
  applications,
  reminders,
  type Application,
  type Reminder,
  type Remote,
  type Status,
} from "./schema";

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

export type SearchFilters = {
  q?: string;
  status?: Status[];
  source?: string[];
  remote?: Remote[];
  limit?: number;
};

export async function searchApplications(filters: SearchFilters = {}): Promise<Application[]> {
  const where: ReturnType<typeof and>[] = [];
  const q = filters.q?.trim();
  if (q) {
    const like = `%${q.replace(/[%_]/g, (m) => `\\${m}`)}%`;
    where.push(
      or(
        ilike(applications.title, like),
        ilike(applications.company, like),
        ilike(applications.notes, like),
        ilike(applications.location, like)
      )!
    );
  }
  if (filters.status && filters.status.length > 0) {
    where.push(inArray(applications.status, filters.status));
  }
  if (filters.source && filters.source.length > 0) {
    where.push(inArray(applications.source, filters.source));
  }
  if (filters.remote && filters.remote.length > 0) {
    where.push(inArray(applications.remote, filters.remote));
  }

  return db
    .select()
    .from(applications)
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(applications.appliedAt))
    .limit(filters.limit ?? 100);
}

export async function listDistinctSources(): Promise<string[]> {
  const rows = await db
    .selectDistinct({ source: applications.source })
    .from(applications);
  return rows.map((r) => r.source).filter((s): s is string => Boolean(s));
}

export type DailyCount = { date: string; count: number };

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

/* ----- reminders ----- */

export type ReminderWithApplication = Reminder & {
  application: Pick<Application, "id" | "company" | "title">;
};

export async function listOpenReminders(): Promise<ReminderWithApplication[]> {
  const rows = await db
    .select({
      reminder: reminders,
      application: {
        id: applications.id,
        company: applications.company,
        title: applications.title,
      },
    })
    .from(reminders)
    .leftJoin(applications, eq(reminders.applicationId, applications.id))
    .where(isNull(reminders.doneAt))
    .orderBy(asc(reminders.dueAt))
    .limit(100);

  return rows
    .filter((r): r is { reminder: Reminder; application: ReminderWithApplication["application"] } =>
      Boolean(r.application)
    )
    .map((r) => ({ ...r.reminder, application: r.application }));
}

export async function listDueReminders(): Promise<ReminderWithApplication[]> {
  const cutoff = new Date();
  cutoff.setUTCHours(23, 59, 59, 999);
  const all = await listOpenReminders();
  return all.filter((r) => new Date(r.dueAt).getTime() <= cutoff.getTime());
}

export async function listRemindersForApplication(
  applicationId: string
): Promise<Reminder[]> {
  return db
    .select()
    .from(reminders)
    .where(eq(reminders.applicationId, applicationId))
    .orderBy(asc(reminders.dueAt));
}
