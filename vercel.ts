import { type VercelConfig } from "@vercel/config/v1";

export const config: VercelConfig = {
  framework: "nextjs",
  buildCommand: "next build",
  crons: [
    {
      // 13:00 UTC ≈ 9 AM Eastern. Cron jobs require a Pro plan on Vercel —
      // on Hobby the cron is registered but won't fire. The endpoint also
      // skips silently when RESEND_API_KEY isn't configured.
      path: "/api/cron/reminders",
      schedule: "0 13 * * *",
    },
    {
      // Re-scan saved CSV schedules daily at 13:05 UTC (just after reminders).
      path: "/api/cron/csv-import",
      schedule: "5 13 * * *",
    },
  ],
};
