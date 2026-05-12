"use client";

import { ChevronDown, FileText } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function JdSnapshot({ text }: { text: string | null }) {
  const [open, setOpen] = useState(false);
  if (!text) return null;

  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const preview = text.slice(0, 280);

  return (
    <div className="surface-card overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-surface-2/40 transition-colors"
      >
        <div className="flex items-center gap-2">
          <FileText className="size-4 text-fg-muted" />
          <span className="text-sm font-medium text-fg">Saved posting</span>
          <span className="text-xs font-mono text-fg-subtle">
            · {wordCount.toLocaleString()} words
          </span>
        </div>
        <ChevronDown
          className={cn(
            "size-4 text-fg-subtle transition-transform",
            open && "rotate-180"
          )}
        />
      </button>
      <div
        className={cn(
          "border-t border-border px-5 py-4 text-sm text-fg-muted leading-relaxed whitespace-pre-wrap",
          !open && "max-h-24 overflow-hidden relative"
        )}
      >
        {open ? text : preview + (text.length > preview.length ? "…" : "")}
        {!open && (
          <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-surface to-transparent pointer-events-none" />
        )}
      </div>
    </div>
  );
}
