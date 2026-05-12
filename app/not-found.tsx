import Link from "next/link";
import { TopNav } from "@/components/top-nav";

export default function NotFound() {
  return (
    <>
      <TopNav />
      <main className="mx-auto w-full max-w-[1200px] px-6 py-24 text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-fg-subtle font-mono mb-3">
          404
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-fg">
          Entry not found
        </h1>
        <p className="text-fg-muted mt-2">
          The page you're looking for doesn't exist.
        </p>
        <Link
          href="/"
          className="inline-block mt-6 px-4 py-2 rounded-md bg-fg text-bg text-sm font-medium hover:bg-fg/90 transition-colors"
        >
          Back to dashboard
        </Link>
      </main>
    </>
  );
}
