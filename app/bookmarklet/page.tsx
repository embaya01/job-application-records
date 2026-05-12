import { headers } from "next/headers";
import Link from "next/link";
import { ArrowLeft, Bookmark } from "lucide-react";
import { TopNav } from "@/components/top-nav";

export const dynamic = "force-dynamic";

export default async function BookmarkletPage() {
  const h = await headers();
  const host = h.get("host") ?? "";
  const proto =
    h.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  const baseUrl = `${proto}://${host}`;

  // The bookmarklet redirects the current tab to the dashboard with the
  // current page URL pre-filled. The dashboard reads ?addUrl=… and the
  // PasteBox auto-runs extraction on mount.
  const code = `javascript:(function(){var u=encodeURIComponent(location.href);location.href='${baseUrl}/?addUrl='+u;})();`;

  return (
    <>
      <TopNav subtitle="Bookmarklet" />
      <main className="mx-auto w-full max-w-[800px] px-6 py-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-fg-muted hover:text-fg transition-colors mb-6"
        >
          <ArrowLeft className="size-3.5" />
          Back to dashboard
        </Link>

        <header className="mb-8">
          <div className="inline-flex size-10 grid place-items-center rounded-lg bg-surface-3 border border-border mb-4">
            <Bookmark className="size-5 text-fg" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-fg">
            One-click capture
          </h1>
          <p className="text-fg-muted mt-2 max-w-xl">
            Drag the button below to your bookmarks bar. While viewing any job posting,
            click it — Records opens with the confirm dialog pre-filled.
          </p>
        </header>

        <div className="surface-card p-8 mb-6">
          <p className="text-[11px] uppercase tracking-[0.08em] text-fg-subtle font-medium mb-4">
            Step 1 — drag to bookmarks bar
          </p>
          <a
            href={code}
            onClick={(e) => e.preventDefault()}
            className="inline-flex items-center gap-2 px-4 h-10 rounded-md bg-fg text-bg text-sm font-medium cursor-grab active:cursor-grabbing select-none"
            draggable
          >
            <Bookmark className="size-3.5" />
            Add to Records
          </a>
          <p className="text-xs text-fg-subtle mt-4">
            (Clicking here does nothing — you have to <em>drag</em> it to your bookmarks
            bar. Make sure the bookmarks bar is visible:{" "}
            <kbd className="font-mono text-[11px] px-1 py-0.5 rounded bg-surface-3 border border-border">
              Ctrl+Shift+B
            </kbd>{" "}
            in most browsers.)
          </p>
        </div>

        <ol className="space-y-3 text-sm text-fg-muted list-decimal pl-5">
          <li>Navigate to any job posting (LinkedIn, Indeed, Greenhouse, etc.).</li>
          <li>
            Click the <strong className="text-fg">Add to Records</strong> bookmark
            you just saved.
          </li>
          <li>
            Records opens, runs extraction in the background, and pops the confirm
            dialog with the fields pre-filled. Review and save.
          </li>
        </ol>

        <div className="mt-10 p-4 rounded-lg border border-border bg-surface-2/40 text-xs text-fg-muted">
          <p className="font-medium text-fg mb-1">Why a bookmarklet, not an extension?</p>
          <p>
            A bookmarklet works in every browser without an install step or
            permissions prompt. v2.1 will add a proper MV3 extension; for now this is
            the fastest path.
          </p>
        </div>
      </main>
    </>
  );
}
