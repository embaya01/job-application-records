/**
 * RFC-4180-compatible CSV parser that correctly handles multi-line quoted fields.
 * Parses character-by-character so quoted newlines are treated as field content,
 * not row separators.
 */
export function parseCsv(text: string): Record<string, string>[] {
  const rows = parseRows(text.replace(/\r\n/g, "\n").replace(/\r/g, "\n"));
  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const out: Record<string, string>[] = [];

  for (let i = 1; i < rows.length; i++) {
    const cells = rows[i];
    // skip completely empty rows
    if (cells.length === 1 && cells[0].trim() === "") continue;
    const obj: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      obj[headers[j]] = cells[j]?.trim() ?? "";
    }
    out.push(obj);
  }

  return out;
}

/** Parse entire CSV text into a 2-D array of strings. */
function parseRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuote = false;
  let i = 0;

  while (i < text.length) {
    const ch = text[i];

    if (inQuote) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          // escaped double-quote
          cell += '"';
          i += 2;
        } else {
          inQuote = false;
          i++;
        }
      } else {
        // newlines inside quotes are part of the field
        cell += ch;
        i++;
      }
    } else {
      if (ch === '"') {
        inQuote = true;
        i++;
      } else if (ch === ",") {
        row.push(cell);
        cell = "";
        i++;
      } else if (ch === "\n") {
        row.push(cell);
        cell = "";
        rows.push(row);
        row = [];
        i++;
      } else {
        cell += ch;
        i++;
      }
    }
  }

  // flush last cell/row
  row.push(cell);
  if (row.some((c) => c !== "")) rows.push(row);

  return rows;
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
  // remote / work style
  "work type": "remote",
  "work_type": "remote",
  "work style": "remote",
  "work_style": "remote",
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
