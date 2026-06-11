import type { NewApplication } from "@/lib/db/schema";
import { STATUSES, EMPLOYMENT_TYPES, REMOTES } from "@/lib/db/schema";
import { normalisedRow } from "./parse";

export type RowError = { row: number; reason: string };

export type MappedRow =
  | { ok: true; data: Omit<NewApplication, "id" | "createdAt" | "updatedAt"> }
  | { ok: false; error: RowError };

/**
 * Convert a raw CSV row (any header casing) to a NewApplication.
 * Returns { ok: false } with a reason when required fields are missing / invalid.
 * Values that are blank or literally "Unknown" are treated as absent.
 */
export function mapRow(raw: Record<string, string>, rowIndex: number): MappedRow {
  const r = normalisedRow(raw);

  const title = r.title?.trim();
  const company = r.company?.trim();
  // Fall back to external_job_link if job_link (url) is empty
  const url = r.url?.trim() || r.external_job_link?.trim() || "";

  if (!title) return { ok: false, error: { row: rowIndex, reason: "missing title" } };
  if (!company) return { ok: false, error: { row: rowIndex, reason: "missing company" } };
  if (!url) return { ok: false, error: { row: rowIndex, reason: "missing url" } };

  try { new URL(url); } catch {
    return { ok: false, error: { row: rowIndex, reason: "invalid url: " + url } };
  }

  // appliedAt
  let appliedAt: Date | undefined;
  const rawDate = r.applied_at?.trim();
  if (rawDate) {
    const d = new Date(rawDate);
    if (!isNaN(d.getTime())) appliedAt = d;
  }

  // status
  const rawStatus = r.status?.trim().toLowerCase() as typeof STATUSES[number] | undefined;
  const status = rawStatus && (STATUSES as readonly string[]).includes(rawStatus)
    ? (rawStatus as typeof STATUSES[number])
    : "applied";

  // salary
  const salaryMin = parseIntOrUndef(r.salary_min);
  const salaryMax = parseIntOrUndef(r.salary_max);
  const salaryCurrency = r.salary_currency?.trim().toUpperCase().slice(0, 3) || undefined;

  // employmentType
  const rawEt = normaliseEmploymentType(r.employment_type);
  const employmentType = rawEt && (EMPLOYMENT_TYPES as readonly string[]).includes(rawEt)
    ? (rawEt as typeof EMPLOYMENT_TYPES[number])
    : undefined;

  // remote
  const rawRemote = r.remote?.trim().toLowerCase();
  const remote = rawRemote && (REMOTES as readonly string[]).includes(rawRemote)
    ? (rawRemote as typeof REMOTES[number])
    : undefined;

  const data: Omit<NewApplication, "id" | "createdAt" | "updatedAt"> = {
    title,
    company,
    url,
    status,
    ...(appliedAt ? { appliedAt } : {}),
    ...(r.location?.trim() ? { location: r.location.trim() } : {}),
    ...(r.source?.trim() ? { source: r.source.trim() } : {}),
    ...(r.notes?.trim() ? { notes: r.notes.trim() } : {}),
    ...(r.job_description?.trim() ? { jobDescription: r.job_description.trim() } : {}),
    ...(present(r.recruiter_name) ? { recruiterName: r.recruiter_name!.trim() } : {}),
    ...(present(r.recruiter_email) ? { recruiterEmail: r.recruiter_email!.trim() } : {}),
    ...(present(r.recruiter_url) ? { recruiterUrl: r.recruiter_url!.trim() } : {}),
    ...(salaryMin !== undefined ? { salaryMin } : {}),
    ...(salaryMax !== undefined ? { salaryMax } : {}),
    ...(salaryCurrency ? { salaryCurrency } : {}),
    ...(employmentType ? { employmentType } : {}),
    ...(remote ? { remote } : {}),
    tags: [],
  };

  return { ok: true, data };
}

/** Returns true if value exists, is not blank, and is not "Unknown". */
function present(s: string | undefined): boolean {
  if (!s?.trim()) return false;
  return s.trim().toLowerCase() !== "unknown";
}

function parseIntOrUndef(s: string | undefined): number | undefined {
  if (!s?.trim()) return undefined;
  const n = parseInt(s.replace(/[^0-9]/g, ""), 10);
  return isNaN(n) ? undefined : n;
}

function normaliseEmploymentType(s: string | undefined): string | undefined {
  if (!s) return undefined;
  return s.trim().toLowerCase().replace(/[-\s]+/g, "_");
}
