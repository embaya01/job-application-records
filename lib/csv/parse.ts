/**
 * Minimal RFC-4180-compatible CSV parser.
 * Returns an array of row objects keyed by the header row.
 */
export function parseCsv(text: string): Record<string, string>[] {
  const lines = splitLines(text);
  if (lines.length < 2) return [];

  const headers = splitRow(lines[0]).map((h) => h.trim().toLowerCase());
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const cells = splitRow(line);
    const obj: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      obj[headers[j]] = cells[j]?.trim() ?? "";
    }
    rows.push(obj);
  }

  return rows;
}

function splitLines(text: string): string[] {
  return text.split(/\r?\n/);
}

function splitRow(row: string): string[] {
  const cells: string[] = [];
  let cur = "";
  let inQuote = false;

  for (let i = 0; i < row.length; i++) {
    const ch = row[i];
    if (inQuote) {
      if (ch === '"') {
        if (row[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuote = false;
        }
      } else {
        cur += ch;
      }
    } else {
      if (ch === '"') {
        inQuote = true;
      } else if (ch === ",") {
        cells.push(cur);
        cur = "";
      } else {
        cur += ch;
      }
    }
  }
  cells.push(cur);
  return cells;
}

const ALIASES: Record<string, string> = {
  // title
  "job title": "title",
  "job_title": "title",
  position: "title",
  role: "title",
  // company
  employer: "company",
  organization: "company",
  organisation: "company",
  // url
  link: "url",
  "job url": "url",
  "job_url": "url",
  "application url": "url",
  "application_url": "url",
  "job link": "url",
  "posting url": "url",
  // external job link - kept as its own key so map-row can use it as fallback
  "external job link": "external_job_link",
  "external_job_link": "external_job_link",
  // location
  city: "location",
  office: "location",
  // applied_at
  "applied date": "applied_at",
  "applied_date": "applied_at",
  "date applied": "applied_at",
  "date_applied": "applied_at",
  date: "applied_at",
  // salary
  "salary min": "salary_min",
  "min salary": "salary_min",
  "salary minimum": "salary_min",
  "salary max": "salary_max",
  "max salary": "salary_max",
  "salary maximum": "salary_max",
  currency: "salary_currency",
  "salary currency": "salary_currency",
  // employment type
  "employment type": "employment_type",
  type: "employment_type",
  // remote
  "work type": "remote",
  "work_type": "remote",
  // recruiter
  recruiter: "recruiter_name",
  "recruiter name": "recruiter_name",
  "hr name": "recruiter_name",
  "hr_name": "recruiter_name",
  "recruiter email": "recruiter_email",
  "hr link": "recruiter_url",
  "hr_link": "recruiter_url",
  "hr url": "recruiter_url",
  // notes
  comments: "notes",
  comment: "notes",
  description: "notes",
};

export function normaliseHeader(raw: string): string {
  const lower = raw.trim().toLowerCase();
  return ALIASES[lower] ?? lower.replace(/\s+/g, "_");
}

export function normalisedRow(raw: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    out[normaliseHeader(k)] = v;
  }
  return out;
}
