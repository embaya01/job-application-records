import Link from "next/link";
import { Briefcase } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";

export function TopNav({ subtitle }: { subtitle?: string }) {
  return (
    <header className="sticky top-0 z-30 backdrop-blur-md bg-bg/80 border-b border-border">
      <div className="mx-auto max-w-[1200px] px-6 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <span className="grid place-items-center size-7 rounded-md bg-surface-3 border border-border text-fg">
            <Briefcase className="size-3.5" />
          </span>
          <span className="font-medium text-fg tracking-tight">Records</span>
          {subtitle && (
            <>
              <span className="text-fg-subtle">/</span>
              <span className="text-fg-muted text-sm">{subtitle}</span>
            </>
          )}
        </Link>
        <div className="flex items-center gap-3">
          <a
            href="https://github.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs text-fg-subtle hover:text-fg transition-colors font-mono"
          >
            v0.1.0
          </a>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
