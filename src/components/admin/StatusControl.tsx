"use client";

import { useTransition } from "react";
import { updateLeadStatus } from "@/app/actions/leads";
import { LEAD_STATUSES } from "@/lib/constants";
import type { LeadStatus } from "@/lib/types";

// Moves a lead through the pipeline. A row of stage buttons makes the path
// obvious at a glance; the current stage is highlighted.
export function StatusControl({
  leadId,
  current,
}: {
  leadId: string;
  current: LeadStatus;
}) {
  const [isPending, startTransition] = useTransition();

  function move(status: LeadStatus) {
    if (status === current) return;
    const fd = new FormData();
    fd.set("lead_id", leadId);
    fd.set("status", status);
    startTransition(() => updateLeadStatus(fd));
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {LEAD_STATUSES.map((s) => {
          const active = s.value === current;
          return (
            <button
              key={s.value}
              onClick={() => move(s.value)}
              disabled={isPending || active}
              className={`rounded-full px-3.5 py-1.5 text-sm transition-colors disabled:cursor-default ${
                active
                  ? "bg-ink text-cream"
                  : "bg-ink/5 text-ink/70 hover:bg-rust hover:text-cream disabled:opacity-60"
              }`}
            >
              {s.label}
            </button>
          );
        })}
      </div>
      {isPending && <p className="mt-2 text-xs text-ink/40">Saving</p>}
    </div>
  );
}
