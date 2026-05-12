import * as cheerio from "cheerio";
import type { ExtractedFields } from "../types";

export function parseAshby(html: string, url: string): Partial<ExtractedFields> {
  const $ = cheerio.load(html);

  // Ashby renders job pages with JSON-LD JobPosting.
  const ldRaw = $('script[type="application/ld+json"]').first().contents().text();
  if (ldRaw) {
    try {
      const ld = JSON.parse(ldRaw);
      const hiringOrg = ld.hiringOrganization as { name?: string } | undefined;
      const jobLocation = ld.jobLocation as
        | { address?: { addressLocality?: string; addressRegion?: string } }
        | undefined;
      return {
        title: typeof ld.title === "string" ? ld.title : undefined,
        company: hiringOrg?.name,
        location: jobLocation?.address
          ? [jobLocation.address.addressLocality, jobLocation.address.addressRegion]
              .filter(Boolean)
              .join(", ")
          : undefined,
        employmentType: mapType(ld.employmentType),
        url,
      };
    } catch {
      /* fall through to DOM scrape */
    }
  }

  const title = $("h1").first().text().trim();
  const company =
    $('meta[property="og:site_name"]').attr("content")?.trim() ||
    $('[class*="company"] [class*="name"]').first().text().trim() ||
    "";
  return {
    title: title || undefined,
    company: company || undefined,
    url,
  };
}

function mapType(
  t: unknown
): "full_time" | "part_time" | "contract" | "internship" | undefined {
  if (typeof t !== "string") return undefined;
  const s = t.toUpperCase();
  if (s.includes("FULL")) return "full_time";
  if (s.includes("PART")) return "part_time";
  if (s.includes("CONTRACT") || s.includes("TEMP")) return "contract";
  if (s.includes("INTERN")) return "internship";
  return undefined;
}
