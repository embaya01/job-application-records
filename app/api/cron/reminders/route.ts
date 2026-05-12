import { NextResponse } from "next/server";
import { listDueReminders } from "@/lib/db/queries";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET(req: Request) {
  // Vercel Cron sends `Authorization: Bearer <CRON_SECRET>` when CRON_SECRET
  // is set in env vars. Reject anything else to keep this endpoint private.
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const due = await listDueReminders();

  if (due.length === 0) {
    return NextResponse.json({ ok: true, sent: false, reason: "no reminders due" });
  }

  const resendKey = process.env.RESEND_API_KEY;
  const to = process.env.DIGEST_TO_EMAIL;
  if (!resendKey || !to) {
    return NextResponse.json({
      ok: true,
      sent: false,
      reason: "RESEND_API_KEY or DIGEST_TO_EMAIL not set",
      due: due.length,
    });
  }

  const html = renderDigestHtml(due);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.DIGEST_FROM_EMAIL ?? "Records <records@resend.dev>",
      to,
      subject: `${due.length} reminder${due.length === 1 ? "" : "s"} due today`,
      html,
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    return NextResponse.json(
      { ok: false, sent: false, error: errBody.slice(0, 500) },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true, sent: true, count: due.length });
}

function renderDigestHtml(
  due: Awaited<ReturnType<typeof listDueReminders>>
): string {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ??
    `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "job-application-records.vercel.app"}`;

  const rows = due
    .map((r) => {
      const due = new Date(r.dueAt);
      const overdue = due.getTime() < Date.now() - 86_400_000;
      const dueLabel = overdue ? "OVERDUE" : "due today";
      return `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #e4e4e7;">
            <div style="font-family:system-ui;font-size:14px;color:#111;">${escapeHtml(r.note)}</div>
            <div style="font-family:ui-monospace,monospace;font-size:12px;color:#71717a;margin-top:2px;">
              <a href="${baseUrl}/applications/${r.application.id}" style="color:#71717a;text-decoration:none;">${escapeHtml(r.application.company)}</a>
              · <span style="color:${overdue ? "#f43f5e" : "#71717a"};">${dueLabel}</span>
            </div>
          </td>
        </tr>`;
    })
    .join("");

  return `
    <div style="font-family:system-ui;background:#fafafa;padding:24px;">
      <div style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #e4e4e7;border-radius:10px;padding:24px;">
        <h1 style="margin:0 0 4px;font-size:18px;color:#09090b;">Reminders due</h1>
        <p style="margin:0 0 16px;color:#71717a;font-size:13px;">${due.length} item${due.length === 1 ? "" : "s"} waiting on you.</p>
        <table style="width:100%;border-collapse:collapse;">${rows}</table>
        <p style="margin-top:20px;font-size:12px;color:#71717a;">
          <a href="${baseUrl}/" style="color:#71717a;">Open Records →</a>
        </p>
      </div>
    </div>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
