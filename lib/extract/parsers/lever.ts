import * as cheerio from "cheerio";
import type { ExtractedFields } from "../types";

export function parseLever(html: string, url: string): Partial<ExtractedFields> {
  const $ = cheerio.load(html);

  const title = $(".posting-headline h2").first().text().trim() || $("h2").first().text().trim();

  const company =
    $(".main-header-logo img").attr("alt")?.trim() ||
    $('meta[property="og:site_name"]').attr("content")?.trim() ||
    "";

  const categories = $(".posting-categories .sort-by-time, .posting-categories .location")
    .map((_, el) => $(el).text().trim())
    .get();
  const location = categories.find((c) => /^[A-Z]/.test(c)) || categories[0] || "";

  const commitment =
    $(".posting-categories .commitment").first().text().trim().toLowerCase() || "";

  return {
    title: title || undefined,
    company: company || undefined,
    location: location || undefined,
    employmentType: commitmentToType(commitment),
    url,
  };
}

function commitmentToType(
  c: string
): "full_time" | "part_time" | "contract" | "internship" | undefined {
  if (!c) return undefined;
  if (c.includes("intern")) return "internship";
  if (c.includes("contract") || c.includes("temp")) return "contract";
  if (c.includes("part")) return "part_time";
  if (c.includes("full")) return "full_time";
  return undefined;
}
