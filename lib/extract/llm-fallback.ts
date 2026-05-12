import { generateObject } from "ai";
import { z } from "zod";
import type { BoardId } from "./detect-board";
import { cleanHtmlForLlm } from "./fetch-html";
import type { ExtractedFields } from "./types";

const ExtractionSchema = z.object({
  title: z.string().describe("Job title").optional(),
  company: z.string().describe("Hiring company name").optional(),
  location: z
    .string()
    .describe("Office city/region as written on the posting; empty string if unspecified")
    .optional(),
  salaryMin: z
    .number()
    .int()
    .nonnegative()
    .describe("Annual salary minimum in major currency units (e.g. 120000 for $120k)")
    .optional(),
  salaryMax: z.number().int().nonnegative().optional(),
  salaryCurrency: z
    .string()
    .length(3)
    .describe("ISO 4217 currency code, e.g. USD, EUR, GBP")
    .optional(),
  employmentType: z
    .enum(["full_time", "part_time", "contract", "internship"])
    .optional(),
  remote: z.enum(["onsite", "hybrid", "remote"]).optional(),
});

export async function llmExtract(
  html: string,
  url: string,
  board: BoardId
): Promise<{ fields: Partial<ExtractedFields>; ok: boolean; error?: string }> {
  const cleaned = cleanHtmlForLlm(html);

  try {
    const { object } = await generateObject({
      model: "anthropic/claude-haiku-4-5",
      schema: ExtractionSchema,
      system:
        "You extract structured job posting metadata from raw HTML. Return only fields you are confident about. If a value isn't clearly present, omit it (do not guess). Salary numbers must be annualized integers in major units. Currency must be ISO 4217.",
      prompt: [
        `Source: job board "${board}".`,
        `Source URL: ${url}`,
        `Page HTML (whitespace-collapsed, scripts/styles stripped):`,
        cleaned,
      ].join("\n\n"),
    });

    return { fields: object, ok: true };
  } catch (err) {
    return {
      fields: {},
      ok: false,
      error: err instanceof Error ? err.message : "llm extraction failed",
    };
  }
}
