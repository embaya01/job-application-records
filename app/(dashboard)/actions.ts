"use server";

import { and, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db/client";
import { applications, csvSchedules, reminders, STATUSES } from "@/lib/db/schema";
import { parseCsv } from "@/lib/csv/parse";
import { mapRow } from "@/lib/csv/map-row";

const NewAppSchema = z.object({
  title: z.string().min(1).max(200),
  company: z.string().min(1).max(200),
  location: z.string().max(200).optional(),
  url: z.string().url(),
  source: z.string().max(40).optional(),
  salaryMin: z.number().int().nonnegative().optional(),
  salaryMax: z.number().int().nonnegative().optional(),
  salaryCurrency: z.string().length(3).optional(),
  employmentType: z.enum(["full_time", "part_time", "contract", "internship"]).optional(),
  remote: z.enum(["onsite", "hybrid", "remote"]).optional(),
  status: z.enum(STATUSES as [string, ...string[]]).default("applied"),
  notes: z.string().max(5000).optional(),
  jobDescription: z.string().max(20_000).optional(),
  recruiterName: z.string().max(120).optional(),
  recruiterEmail: z.string().email().max(200).optional().or(z.literal("")),
  recruiterUrl: z.string().url().max(500).optional().or(z.literal("")),
  tags: z.array(z.string().max(40)).max(20).default([]),
});

function normalizeOptional<T extends Record<string, unknown>>(input: T): T {
  const out = { ...input } as Record<string, unknown>;
  for (const k of ["recruiterEmail", "recruiterUrl", "recruiterName", "jobDescription"]) {
    if (out[k] === "") out[k] = undefined;
  }
  return out as T;
}

export async function createApplication(
  input: z.input<typeof NewAppSchema>
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const parsed = NewAppSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  try {
    const data = normalizeOptional(parsed.data);
    const [row] = await db
      .insert(applications)
      .values({
        ...data,
        status: parsed.data.status as (typeof STATUSES)[number],
      })
      .returning({ id: applications.id });
    revalidatePath("/");
    return { ok: true, id: row.id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Insert failed" };
  }
}

export async function updateStatus(
  id: string,
  status: (typeof STATUSES)[number]
): Promise<{ ok: boolean }> {
  if (!STATUSES.includes(status)) return { ok: false };
  await db
    .update(applications)
    .set({ status, updatedAt: new Date() })
    .where(eq(applications.id, id));
  revalidatePath("/");
  revalidatePath(`/applications/${id}`);
  return { ok: true };
}

const UpdateSchema = NewAppSchema.partial();

export async function updateApplication(
  id: string,
  input: z.input<typeof UpdateSchema>
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = UpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { status, ...rest } = normalizeOptional(parsed.data);
  const patch = {
    ...rest,
    ...(status ? { status: status as (typeof STATUSES)[number] } : {}),
    updatedAt: new Date(),
  };
  await db.update(applications).set(patch).where(eq(applications.id, id));
  revalidatePath("/");
  revalidatePath(`/applications/${id}`);
  return { ok: true };
}

export async function deleteApplication(id: string): Promise<void> {
  await db.delete(applications).where(eq(applications.id, id));
  revalidatePath("/");
  redirect("/");
}

/* ----- reminders ----- */

const NewReminderSchema = z.object({
  applicationId: z.string().uuid(),
  dueAt: z.string().datetime().or(z.date()),
  note: z.string().min(1).max(500),
});

export async function createReminder(
  input: z.input<typeof NewReminderSchema>
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const parsed = NewReminderSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid reminder" };
  }
  try {
    const due = parsed.data.dueAt instanceof Date ? parsed.data.dueAt : new Date(parsed.data.dueAt);
    const [row] = await db
      .insert(reminders)
      .values({
        applicationId: parsed.data.applicationId,
        dueAt: due,
        note: parsed.data.note,
      })
      .returning({ id: reminders.id });
    revalidatePath("/");
    revalidatePath(`/applications/${parsed.data.applicationId}`);
    return { ok: true, id: row.id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Insert failed" };
  }
}

export async function completeReminder(id: string): Promise<{ ok: boolean }> {
  const [row] = await db
    .update(reminders)
    .set({ doneAt: new Date() })
    .where(and(eq(reminders.id, id), isNull(reminders.doneAt)))
    .returning({ applicationId: reminders.applicationId });
  revalidatePath("/");
  if (row?.applicationId) revalidatePath(`/applications/${row.applicationId}`);
  return { ok: Boolean(row) };
}

export async function reopenReminder(id: string): Promise<{ ok: boolean }> {
  const [row] = await db
    .update(reminders)
    .set({ doneAt: null })
    .where(eq(reminders.id, id))
    .returning({ applicationId: reminders.applicationId });
  revalidatePath("/");
  if (row?.applicationId) revalidatePath(`/applications/${row.applicationId}`);
  return { ok: Boolean(row) };
}

export async function deleteReminder(id: string): Promise<{ ok: boolean }> {
  const [row] = await db
    .delete(reminders)
    .where(eq(reminders.id, id))
    .returning({ applicationId: reminders.applicationId });
  revalidatePath("/");
  if (row?.applicationId) revalidatePath(`/applications/${row.applicationId}`);
  return { ok: Boolean(row) };
}

/* ----- CSV import ----- */

export type CsvImportResult = {
  ok: boolean;
  imported: number;
  skipped: number;
  errors: { row: number; reason: string }[];
  error?: string;
};

/**
 * Parse a raw CSV string and bulk-insert applications.
 * Rows whose URL already exists in the DB are silently skipped.
 */
export async function importCsvContent(csvText: string): Promise<CsvImportResult> {
  try {
    const rawRows = parseCsv(csvText);
    if (rawRows.length === 0) {
      return { ok: true, imported: 0, skipped: 0, errors: [] };
    }

    const mapped = rawRows.map((r, i) => mapRow(r, i + 2)); // row 1 = header
    const valid = mapped.filter((m) => m.ok) as Extract<typeof mapped[number], { ok: true }>[];
    const parseErrors = mapped
      .filter((m) => !m.ok)
      .map((m) => (m as Extract<typeof mapped[number], { ok: false }>).error);

    if (valid.length === 0) {
      return { ok: true, imported: 0, skipped: rawRows.length, errors: parseErrors };
    }

    // Fetch URLs that already exist
    const urls = valid.map((v) => v.data.url);
    const existing = await db
      .select({ url: applications.url })
      .from(applications)
      .where(inArray(applications.url, urls));
    const existingUrls = new Set(existing.map((e) => e.url));

    const toInsert = valid.filter((v) => !existingUrls.has(v.data.url));
    const skippedDupes = valid.length - toInsert.length;

    if (toInsert.length > 0) {
      await db.insert(applications).values(toInsert.map((v) => v.data));
    }

    revalidatePath("/");
    return {
      ok: true,
      imported: toInsert.length,
      skipped: skippedDupes + parseErrors.length,
      errors: parseErrors,
    };
  } catch (err) {
    return {
      ok: false,
      imported: 0,
      skipped: 0,
      errors: [],
      error: err instanceof Error ? err.message : "Import failed",
    };
  }
}

/* ----- CSV schedules ----- */

const SaveScheduleSchema = z.object({
  name: z.string().min(1).max(120),
  csvContent: z.string().min(1),
  frequency: z.enum(["daily", "weekly"]),
});

export async function saveCsvSchedule(
  input: z.input<typeof SaveScheduleSchema>
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const parsed = SaveScheduleSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { name, csvContent, frequency } = parsed.data;
  const nextRunAt = computeNextRun(frequency);
  try {
    const [row] = await db
      .insert(csvSchedules)
      .values({ name, csvContent, frequency, nextRunAt })
      .returning({ id: csvSchedules.id });
    return { ok: true, id: row.id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Insert failed" };
  }
}

export async function deleteCsvSchedule(id: string): Promise<{ ok: boolean }> {
  await db.delete(csvSchedules).where(eq(csvSchedules.id, id));
  return { ok: true };
}

export async function listCsvSchedules() {
  return db
    .select()
    .from(csvSchedules)
    .orderBy(csvSchedules.createdAt);
}

function computeNextRun(frequency: "daily" | "weekly"): Date {
  const d = new Date();
  d.setUTCHours(13, 0, 0, 0); // same time as reminder cron
  if (frequency === "daily") {
    if (d <= new Date()) d.setUTCDate(d.getUTCDate() + 1);
  } else {
    // next Monday
    const day = d.getUTCDay(); // 0=Sun
    const daysUntilMonday = day === 0 ? 1 : 8 - day;
    d.setUTCDate(d.getUTCDate() + daysUntilMonday);
  }
  return d;
}
