import * as cheerio from "cheerio";
import type { ExtractedFields } from "../types";

export function parseWorkday(html: string, url: string): Partial<ExtractedFields> {
  const $ = cheerio.load(html);

  // Workday tends to ship server-rendered headings + JSON-LD.
  const ld = $('script[type="application/ld+json"]')
    .map((_, el) => $(el).contents().text())
    .get()
    .map((s) => {
      try {
        return JSON.parse(s);
      } catch {
        return null;
      }
    })
    .find(
      (j: unknown) =>
        j &&
        typeof j === "object" &&
        (j as { "@type"?: string })["@type"] === "JobPosting"
    ) as Record<string, unknown> | undefined;

  if (ld) {
    const title = typeof ld.title === "string" ? ld.title : undefined;
    const hiringOrg = ld.hiringOrganization as { name?: string } | undefined;
    const jobLocation = ld.jobLocation as
      | { address?: { addressLocality?: string; addressRegion?: string } }
      | undefined;
    const loc = jobLocation?.address
      ? [jobLocation.address.addressLocality, jobLocation.address.addressRegion]
          .filter(Boolean)
          .join(", ")
      : undefined;
    return {
      title,
      company: hiringOrg?.name,
      location: loc,
      url,
    };
  }

  const title = $('[data-automation-id="jobPostingHeader"]').first().text().trim() || $("h1").first().text().trim();
  const location = $('[data-automation-id="locations"]').first().text().trim();

  return {
    title: title || undefined,
    location: location || undefined,
    url,
  };
}
