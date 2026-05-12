"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db/client";
import { applications, STATUSES } from "@/lib/db/schema";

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
  tags: z.array(z.string().max(40)).max(20).default([]),
});

export async function createApplication(
  input: z.input<typeof NewAppSchema>
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const parsed = NewAppSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  try {
    const [row] = await db
      .insert(applications)
      .values({
        ...parsed.data,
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
  const { status, ...rest } = parsed.data;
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
