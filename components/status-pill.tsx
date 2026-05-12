import { cn } from "@/lib/utils";
import type { Status } from "@/lib/db/schema";

const LABELS: Record<Status, string> = {
  applied: "Applied",
  screening: "Screening",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
  ghosted: "Ghosted",
};

export function StatusPill({
  status,
  className,
}: {
  status: Status;
  className?: string;
}) {
  return (
    <span className={cn("status-pill", className)} data-status={status}>
      {LABELS[status]}
    </span>
  );
}
