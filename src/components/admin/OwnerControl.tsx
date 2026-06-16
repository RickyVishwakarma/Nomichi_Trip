"use client";

import { useTransition } from "react";
import { assignOwner } from "@/app/actions/leads";
import type { Profile } from "@/lib/types";

// Assigns (or unassigns) the team member responsible for a lead.
export function OwnerControl({
  leadId,
  currentOwnerId,
  profiles,
}: {
  leadId: string;
  currentOwnerId: string | null;
  profiles: Pick<Profile, "id" | "full_name">[];
}) {
  const [isPending, startTransition] = useTransition();

  function onChange(ownerId: string) {
    const fd = new FormData();
    fd.set("lead_id", leadId);
    fd.set("owner_id", ownerId);
    startTransition(() => assignOwner(fd));
  }

  return (
    <select
      className="field-input"
      value={currentOwnerId ?? ""}
      onChange={(e) => onChange(e.target.value)}
      disabled={isPending}
      aria-label="Assign owner"
    >
      <option value="">Unassigned</option>
      {profiles.map((p) => (
        <option key={p.id} value={p.id}>
          {p.full_name}
        </option>
      ))}
    </select>
  );
}
