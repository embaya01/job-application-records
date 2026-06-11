import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { csvSchedules } from "@/lib/db/schema";
import { importCsvContent } from "@/app/(dashboard)/actions";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: Request) {
  // Same CRON_SECRET guard as the reminders cron
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const now = new Date();

  // Fetch all active schedules whose next_run_at is due
  const due = await db
    .select()
    .from(csvSchedules)
    .where(
      // is_active = true AND next_run_at <= now
      eq(csvSchedules.isActive, true)
    );

  const dueDue = due.filter((s) => new Date(s.nextRunAt) <= now);

  if (dueDue.length === 0) {
    return NextResponse.json({ ok: true, processed: 0 });
  }

  const results = await Promise.allSettled(
    dueDue.map(async (schedule) => {
      const res = await importCsvContent(schedule.csvContent);

      // Compute next run
      const next = new Date(now);
      next.setUTCHours(13, 0, 0, 0);
      if (schedule.frequency === "daily") {
        next.setUTCDate(next.getUTCDate() + 1);
      } else {
        // next Monday
        const day = next.getUTCDay();
        const daysUntilMonday = day === 0 ? 1 : 8 - day;
        next.setUTCDate(next.getUTCDate() + daysUntilMonday);
      }

      await db
        .update(csvSchedules)
        .set({
          lastRunAt: now,
          lastRunImported: res.imported,
          lastRunSkipped: res.skipped,
          nextRunAt: next,
          updatedAt: now,
        })
        .where(eq(csvSchedules.id, schedule.id));

      return { id: schedule.id, name: schedule.name, ...res };
    })
  );

  const summary = results.map((r, i) =>
    r.status === "fulfilled"
      ? r.value
      : { id: dueDue[i].id, error: String(r.reason) }
  );

  return NextResponse.json({ ok: true, processed: dueDue.length, results: summary });
}
