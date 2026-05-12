"use client";

import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { StatusPill } from "./status-pill";
import { STATUSES, type Remote, type Status } from "@/lib/db/schema";
import { cn } from "@/lib/utils";

const REMOTES: Array<{ value: Remote; label: string }> = [
  { value: "onsite", label: "On-site" },
  { value: "hybrid", label: "Hybrid" },
  { value: "remote", label: "Remote" },
];

type Props = {
  sources: string[];
  totalCount: number;
  filteredCount: number;
};

export function TableFilterBar({ sources, totalCount, filteredCount }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const initialQ = params.get("q") ?? "";
  const [q, setQ] = useState(initialQ);
  const initialMount = useRef(true);

  const selectedStatuses = useMemo(() => new Set(params.getAll("status")), [params]);
  const selectedSources = useMemo(() => new Set(params.getAll("source")), [params]);
  const selectedRemotes = useMemo(() => new Set(params.getAll("remote")), [params]);

  // Keep input in sync if URL changes from elsewhere (back/forward).
  useEffect(() => {
    if (initialQ !== q && document.activeElement?.tagName !== "INPUT") {
      setQ(initialQ);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQ]);

  // Debounce q → URL.
  useEffect(() => {
    if (initialMount.current) {
      initialMount.current = false;
      return;
    }
    const t = setTimeout(() => {
      const next = new URLSearchParams(params.toString());
      if (q.trim()) next.set("q", q.trim());
      else next.delete("q");
      pushParams(next);
    }, 220);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  function pushParams(next: URLSearchParams) {
    startTransition(() => {
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  function toggleMulti(key: "status" | "source" | "remote", value: string) {
    const next = new URLSearchParams(params.toString());
    const current = next.getAll(key);
    next.delete(key);
    if (current.includes(value)) {
      for (const v of current.filter((x) => x !== value)) next.append(key, v);
    } else {
      for (const v of current) next.append(key, v);
      next.append(key, value);
    }
    pushParams(next);
  }

  function clearAll() {
    setQ("");
    pushParams(new URLSearchParams());
  }

  const hasFilters =
    Boolean(q) ||
    selectedStatuses.size > 0 ||
    selectedSources.size > 0 ||
    selectedRemotes.size > 0;

  return (
    <div className="flex flex-col gap-3 px-5 py-3.5 border-b border-border">
      <div className="flex items-center justify-between gap-3">
        <div
          className={cn(
            "flex-1 flex items-center gap-2 rounded-md border border-border bg-surface-2 px-3 h-9 transition-colors",
            "focus-within:border-border-strong focus-within:bg-surface"
          )}
        >
          <Search className="size-3.5 text-fg-subtle shrink-0" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search company, title, location, notes…"
            className="flex-1 bg-transparent outline-none text-sm placeholder:text-fg-subtle"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="Clear search"
              className="text-fg-subtle hover:text-fg"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="text-xs text-fg-muted tabular shrink-0">
          {pending ? (
            <span className="text-fg-subtle">…</span>
          ) : hasFilters ? (
            <span>
              <span className="text-fg">{filteredCount}</span>
              <span className="text-fg-subtle"> / {totalCount}</span>
            </span>
          ) : (
            <span>{totalCount} total</span>
          )}
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={clearAll}
            className="text-xs text-fg-muted hover:text-fg transition-colors font-mono uppercase tracking-wide"
          >
            clear
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <FilterGroup label="Status">
          {STATUSES.map((s) => {
            const active = selectedStatuses.has(s);
            return (
              <button
                key={s}
                type="button"
                onClick={() => toggleMulti("status", s)}
                className={cn(
                  "transition-opacity",
                  active ? "opacity-100" : "opacity-35 hover:opacity-75"
                )}
                aria-pressed={active}
              >
                <StatusPill status={s as Status} />
              </button>
            );
          })}
        </FilterGroup>

        {sources.length > 0 && (
          <FilterGroup label="Source">
            {sources.map((s) => (
              <Chip
                key={s}
                active={selectedSources.has(s)}
                onClick={() => toggleMulti("source", s)}
              >
                {s}
              </Chip>
            ))}
          </FilterGroup>
        )}

        <FilterGroup label="Mode">
          {REMOTES.map(({ value, label }) => (
            <Chip
              key={value}
              active={selectedRemotes.has(value)}
              onClick={() => toggleMulti("remote", value)}
            >
              {label}
            </Chip>
          ))}
        </FilterGroup>
      </div>
    </div>
  );
}

function FilterGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <span className="text-[10px] uppercase tracking-[0.08em] text-fg-subtle font-medium mr-1">
        {label}
      </span>
      {children}
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "px-2 py-0.5 rounded-md font-mono text-[10.5px] uppercase tracking-wide transition-colors border",
        active
          ? "bg-surface-3 text-fg border-border-strong"
          : "bg-surface text-fg-subtle border-border hover:text-fg hover:border-border-strong"
      )}
    >
      {children}
    </button>
  );
}
