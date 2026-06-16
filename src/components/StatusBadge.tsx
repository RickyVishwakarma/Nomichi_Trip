import { LEAD_STATUS_LABELS, LEAD_STATUS_STYLES } from "@/lib/constants";
import type { LeadStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span className={`chip ${LEAD_STATUS_STYLES[status]}`}>
      {LEAD_STATUS_LABELS[status]}
    </span>
  );
}
