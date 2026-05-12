export type BoardId =
  | "linkedin"
  | "indeed"
  | "glassdoor"
  | "greenhouse"
  | "lever"
  | "workday"
  | "ashby"
  | "unknown";

const PATTERNS: Array<[RegExp, BoardId]> = [
  [/(^|\.)linkedin\.com$/i, "linkedin"],
  [/(^|\.)indeed\.com$/i, "indeed"],
  [/(^|\.)glassdoor\.[a-z.]+$/i, "glassdoor"],
  [/(^|\.)greenhouse\.io$/i, "greenhouse"],
  [/(^|\.)boards\.greenhouse\.io$/i, "greenhouse"],
  [/(^|\.)job-boards\.greenhouse\.io$/i, "greenhouse"],
  [/(^|\.)lever\.co$/i, "lever"],
  [/(^|\.)jobs\.lever\.co$/i, "lever"],
  [/(^|\.)myworkdayjobs\.com$/i, "workday"],
  [/(^|\.)workday\.com$/i, "workday"],
  [/(^|\.)ashbyhq\.com$/i, "ashby"],
  [/(^|\.)jobs\.ashbyhq\.com$/i, "ashby"],
];

export function detectBoard(rawUrl: string): BoardId {
  let host: string;
  try {
    host = new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return "unknown";
  }
  for (const [re, id] of PATTERNS) {
    if (re.test(host)) return id;
  }
  return "unknown";
}

export const SCRAPE_FRIENDLY: ReadonlySet<BoardId> = new Set([
  "greenhouse",
  "lever",
  "workday",
  "ashby",
]);

export const NEEDS_LLM: ReadonlySet<BoardId> = new Set([
  "linkedin",
  "indeed",
  "glassdoor",
  "unknown",
]);
