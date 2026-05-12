import { detectBoard, SCRAPE_FRIENDLY, type BoardId } from "./detect-board";
import { cleanHtmlForLlm, fetchHtml } from "./fetch-html";
import { llmExtract } from "./llm-fallback";
import { parseAshby } from "./parsers/ashby";
import { parseGreenhouse } from "./parsers/greenhouse";
import { parseLever } from "./parsers/lever";
import { parseWorkday } from "./parsers/workday";
import type { ExtractResult, ExtractedFields } from "./types";

export type { ExtractResult, ExtractedFields } from "./types";
export type { BoardId } from "./detect-board";

const CORE_FIELDS: Array<keyof ExtractedFields> = ["title", "company", "location"];

function runParser(
  board: BoardId,
  html: string,
  url: string
): Partial<ExtractedFields> {
  switch (board) {
    case "greenhouse":
      return parseGreenhouse(html, url);
    case "lever":
      return parseLever(html, url);
    case "workday":
      return parseWorkday(html, url);
    case "ashby":
      return parseAshby(html, url);
    default:
      return {};
  }
}

function score(fields: Partial<ExtractedFields>): number {
  return CORE_FIELDS.reduce((acc, k) => acc + (fields[k] ? 1 : 0), 0);
}

function merge(
  a: Partial<ExtractedFields>,
  b: Partial<ExtractedFields>
): Partial<ExtractedFields> {
  const out: Partial<ExtractedFields> = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (v === undefined || v === null || v === "") continue;
    if (out[k as keyof ExtractedFields] === undefined || out[k as keyof ExtractedFields] === "") {
      // @ts-expect-error narrow union assignment
      out[k] = v;
    }
  }
  return out;
}

export async function extract(rawUrl: string): Promise<ExtractResult> {
  const url = rawUrl.trim();
  const board = detectBoard(url);
  const warnings: string[] = [];

  const fetched = await fetchHtml(url);
  if (!fetched.ok) {
    return {
      detectedBoard: board,
      fields: { url },
      confidence: "none",
      source: "none",
      warnings: [`fetch failed: ${fetched.error}`],
    };
  }

  const jobDescription = extractReadableText(fetched.html);
  let fields: Partial<ExtractedFields> = { url };
  let source: ExtractResult["source"] = "none";

  if (SCRAPE_FRIENDLY.has(board)) {
    const parsed = runParser(board, fetched.html, url);
    fields = merge(fields, parsed);
    source = score(parsed) > 0 ? "parser" : "none";
  }

  const need = score(fields) < CORE_FIELDS.length;
  if (need) {
    const llm = await llmExtract(fetched.html, url, board);
    if (llm.ok) {
      fields = merge(fields, llm.fields);
      source = source === "parser" ? "parser" : "llm";
    } else if (llm.error) {
      warnings.push(`llm: ${llm.error}`);
    }
  }

  const s = score(fields);
  const confidence: ExtractResult["confidence"] =
    s === 3 ? "high" : s === 2 ? "medium" : s === 1 ? "low" : "none";

  return {
    detectedBoard: board,
    fields: fields as ExtractedFields,
    confidence,
    source,
    jobDescription,
    warnings: warnings.length ? warnings : undefined,
  };
}

function extractReadableText(html: string, maxChars = 16_000): string {
  return cleanHtmlForLlm(html, maxChars)
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
