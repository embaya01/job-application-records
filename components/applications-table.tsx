"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { motion } from "motion/react";
import { StatusPopover } from "./status-popover";
import { TableFilterBar } from "./table-filter-bar";
import { formatMonoDate } from "@/lib/utils";
import type { Application } from "@/lib/db/schema";

export function ApplicationsTable({
  rows,
  sources,
  totalCount,
}: {
  rows: Application[];
  sources: string[];
  totalCount: number;
}) {
  return (
    <section className="surface-card overflow-hidden">
      <header className="flex items-center justify-between px-5 py-3.5 border-b border-border">
        <h2 className="text-sm font-medium text-fg">Applications</h2>
        <span className="text-xs text-fg-muted tabular">
          {rows.length === totalCount
            ? `${totalCount} ${totalCount === 1 ? "entry" : "entries"}`
            : `Showing ${rows.length} of ${totalCount}`}
        </span>
      </header>

      <TableFilterBar
        sources={sources}
        totalCount={totalCount}
        filteredCount={rows.length}
      />

      {rows.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <p className="text-fg-muted text-sm">No matches.</p>
          <p className="text-fg-subtle text-xs mt-1">
            {totalCount === 0
              ? "Paste a posting URL above to add your first entry."
              : "Try clearing some filters."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-surface-2/40">
                <Th className="w-[35%]">Company / role</Th>
                <Th>Location</Th>
                <Th>Source</Th>
                <Th>Status</Th>
                <Th>Applied</Th>
                <Th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <motion.tr
                  key={row.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: Math.min(i * 0.02, 0.4), duration: 0.25 }}
                  className="border-b border-border last:border-b-0 hover:bg-surface-2/40 transition-colors group"
                >
                  <Td>
                    <Link href={`/applications/${row.id}`} className="block min-w-0">
                      <div className="font-medium text-fg truncate">{row.company}</div>
                      <div className="text-xs text-fg-muted truncate mt-0.5">
                        {row.title}
                      </div>
                    </Link>
                  </Td>
                  <Td>
                    <span className="text-sm text-fg-muted">
                      {row.location || "—"}
                      {row.remote && (
                        <span className="ml-1 text-xs text-fg-subtle">
                          · {row.remote}
                        </span>
                      )}
                    </span>
                  </Td>
                  <Td>
                    <span className="font-mono text-xs text-fg-subtle uppercase tracking-wide">
                      {row.source || "—"}
                    </span>
                  </Td>
                  <Td>
                    <StatusPopover application={row} />
                  </Td>
                  <Td>
                    <span className="font-mono text-xs text-fg-muted tabular">
                      {formatMonoDate(row.appliedAt)}
                    </span>
                  </Td>
                  <Td className="text-right pr-4">
                    <a
                      href={row.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-grid place-items-center size-7 rounded-md text-fg-subtle hover:text-fg hover:bg-surface-3 transition-colors"
                      aria-label="Open posting in new tab"
                    >
                      <ExternalLink className="size-3.5" />
                    </a>
                  </Td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Th({
  children,
  className = "",
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <th
      className={`text-left text-[11px] font-medium uppercase tracking-[0.06em] text-fg-subtle px-4 py-2.5 ${className}`}
    >
      {children}
    </th>
  );
}

function Td({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <td className={`px-4 py-3 align-middle ${className}`}>{children}</td>;
}
