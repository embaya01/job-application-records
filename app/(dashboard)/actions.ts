"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db/client";
import { applications, reminders, STATUSES } from "@/lib/db/schema";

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
