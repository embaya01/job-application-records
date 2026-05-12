"use client";

import * as Popover from "@radix-ui/react-popover";
import { Check } from "lucide-react";
import { useTransition } from "react";
import { StatusPill } from "./status-pill";
import { updateStatus } from "@/app/(dashboard)/actions";
import { STATUSES, type Application, type Status } from "@/lib/db/schema";
import { cn } from "@/lib/utils";

export function StatusPopover({ application }: { application: Application }) {
  const [busy, startTransition] = useTransition();

  function setStatus(status: Status) {
    if (status === application.status) return;
    startTransition(async () => {
      await updateStatus(application.id, status);
    });
  }

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          disabled={busy}
          className={cn(
            "cursor-pointer rounded-md transition-opacity",
            busy && "opacity-50"
          )}
          aria-label={`Change status (currently ${application.status})`}
        >
          <StatusPill status={application.status} />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 min-w-[200px] rounded-lg border border-border-strong bg-surface shadow-[0_16px_40px_-12px_rgba(0,0,0,0.5)] p-1.5"
        >
          <p className="px-2 py-1 text-[10px] uppercase tracking-[0.08em] text-fg-subtle font-medium">
            Set status
          </p>
          <ul className="flex flex-col">
            {STATUSES.map((s) => {
              const current = s === application.status;
              return (
                <li key={s}>
                  <Popover.Close asChild>
                    <button
                      type="button"
                      onClick={() => setStatus(s)}
                      className="w-full text-left px-2 py-1.5 flex items-center gap-2.5 hover:bg-surface-2 rounded-md transition-colors"
                    >
                      <StatusPill status={s} />
                      {current && (
                        <Check className="ml-auto size-3.5 text-fg-muted" />
                      )}
                    </button>
                  </Popover.Close>
                </li>
              );
            })}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
