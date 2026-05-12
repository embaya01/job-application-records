import * as cheerio from "cheerio";
import type { ExtractedFields } from "../types";

export function parseGreenhouse(html: string, url: string): Partial<ExtractedFields> {
  const $ = cheerio.load(html);

  const title =
    $("h1.app-title").first().text().trim() ||
    $('h1[class*="JobPostingTitle"]').first().text().trim() ||
    $("h1").first().text().trim();

  const company =
    $(".company-name").first().text().trim() ||
    $('[class*="CompanyHeader"] [class*="name"]').first().text().trim() ||
    $('meta[property="og:site_name"]').attr("content")?.trim() ||
    "";

  const location =
    $(".location").first().text().trim() ||
    $('[class*="JobPostingHeader"] [class*="location"]').first().text().trim() ||
    "";

  return {
    title: title || undefined,
    company: company || undefined,
    location: location || undefined,
    url,
  };
}
