import { config } from "dotenv";
config({ path: ".env.local" });
config();

import { db } from "../lib/db/client";
import { applications } from "../lib/db/schema";

const now = new Date();
const daysAgo = (n: number) => {
  const d = new Date(now);
  d.setDate(d.getDate() - n);
  return d;
};

async function main() {
  await db.insert(applications).values([
  {
    title: "Senior Frontend Engineer",
    company: "Recurse Center",
    location: "Brooklyn, NY (Remote)",
    url: "https://example.com/jobs/recurse-frontend",
    source: "greenhouse",
    appliedAt: daysAgo(0),
    salaryMin: 160000,
    salaryMax: 200000,
    salaryCurrency: "USD",
    employmentType: "full_time",
    remote: "remote",
    status: "applied",
    tags: ["referral"],
  },
  {
    title: "Software Engineer, Platform",
    company: "Linear",
    location: "San Francisco, CA",
    url: "https://example.com/jobs/linear-platform",
    source: "ashby",
    appliedAt: daysAgo(1),
    employmentType: "full_time",
    remote: "hybrid",
    status: "screening",
    tags: ["reach"],
  },
  {
    title: "Product Engineer",
    company: "Vercel",
    location: "Remote (Americas)",
    url: "https://example.com/jobs/vercel-product",
    source: "greenhouse",
    appliedAt: daysAgo(3),
    salaryMin: 170000,
    salaryMax: 210000,
    salaryCurrency: "USD",
    employmentType: "full_time",
    remote: "remote",
    status: "interview",
    tags: ["dream"],
    notes: "Recruiter screen on Friday — talk about the AI gateway extraction work.",
  },
  {
    title: "Full-Stack Engineer",
    company: "Supabase",
    location: "Remote",
    url: "https://example.com/jobs/supabase-fullstack",
    source: "lever",
    appliedAt: daysAgo(7),
    employmentType: "full_time",
    remote: "remote",
    status: "rejected",
  },
  {
    title: "Backend Engineer",
    company: "Plaid",
    location: "New York, NY",
    url: "https://example.com/jobs/plaid-backend",
    source: "linkedin",
    appliedAt: daysAgo(10),
    employmentType: "full_time",
    remote: "onsite",
    status: "ghosted",
  },
  ]);

  console.log("✓ Seeded 5 applications");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
