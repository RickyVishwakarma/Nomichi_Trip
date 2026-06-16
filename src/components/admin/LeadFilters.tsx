"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { LEAD_STATUSES } from "@/lib/constants";
import type { Profile, Trip } from "@/lib/types";

// Search and filter bar for the lead list. Every change is written to the URL
// so filters are shareable and survive a refresh. The page re-fetches on the
// server from those params.
export function LeadFilters({
  trips,
  profiles,
}: {
  trips: Pick<Trip, "id" | "name">[];
  profiles: Pick<Profile, "id" | "full_name">[];
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value && value !== "all") next.set(key, value);
    else next.delete(key);
    startTransition(() => router.push(`/admin/leads?${next.toString()}`));
  }

  function onSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setParam("q", q.trim());
  }

  const hasFilters =
    params.get("q") || params.get("status") || params.get("trip") || params.get("owner");

  return (
    <div className="card mb-5 p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <form onSubmit={onSearchSubmit} className="flex-1">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="field-input"
            placeholder="Search by name, email, or phone"
            aria-label="Search leads"
          />
        </form>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            className="field-input"
            value={params.get("status") ?? "all"}
            onChange={(e) => setParam("status", e.target.value)}
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            {LEAD_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            className="field-input"
            value={params.get("trip") ?? "all"}
            onChange={(e) => setParam("trip", e.target.value)}
            aria-label="Filter by trip"
          >
            <option value="all">All trips</option>
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <select
            className="field-input"
            value={params.get("owner") ?? "all"}
            onChange={(e) => setParam("owner", e.target.value)}
            aria-label="Filter by owner"
          >
            <option value="all">All owners</option>
            <option value="unassigned">Unassigned</option>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {(hasFilters || isPending) && (
        <div className="mt-3 flex items-center gap-3">
          {hasFilters && (
            <button
              onClick={() => {
                setQ("");
                startTransition(() => router.push("/admin/leads"));
              }}
              className="text-sm text-ink/60 hover:text-rust"
            >
              Clear filters
            </button>
          )}
          {isPending && <span className="text-sm text-ink/40">Updating</span>}
        </div>
      )}
    </div>
  );
}
