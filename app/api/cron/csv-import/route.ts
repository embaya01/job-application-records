import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { csvSchedules } from "@/lib/db/schema";
import { importCsvContent } from "@/app/(dashboard)/actions";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== "Bearer " + secret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const now = new Date();

  const all = await db.select().from(csvSchedules).where(eq(csvSchedules.isActive, true));
  const due = all.filter((s) => new Date(s.nextRunAt) <= now);

  if (due.length === 0) {
    return NextResponse.json({ ok: true, processed: 0 });
  }

  const results = await Promise.allSettled(
    due.map(async (schedule) => {
      const res = await importCsvContent(schedule.csvContent);

      const next = new Date(now);
      next.setUTCHours(13, 0, 0, 0);
      if (schedule.frequency === "daily") {
        next.setUTCDate(next.getUTCDate() + 1);
      } else {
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
      : { id: due[i].id, error: String(r.reason) }
  );

  return NextResponse.json({ ok: true, processed: due.length, results: summary });
}
