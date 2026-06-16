"use client";

import type { Trip } from "@/lib/types";
import { formatDateRange, formatPrice } from "@/lib/format";

// A single open trip on the public page. "Enquire" pre-selects this trip in
// the form below and scrolls to it.
export function TripCard({ trip, onEnquire }: { trip: Trip; onEnquire: () => void }) {
  return (
    <article className="card flex flex-col overflow-hidden">
      <div className="flex items-start justify-between gap-4 border-b border-ink/5 bg-sand/15 px-6 py-5">
        <div>
          <h3 className="font-display text-xl font-600 text-ink">{trip.name}</h3>
          <p className="mt-0.5 text-sm text-ink/60">{trip.destination}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-display text-lg font-600 text-rust">{formatPrice(trip.price_inr)}</p>
          <p className="text-xs text-ink/50">including GST</p>
        </div>
      </div>

      <div className="flex flex-1 flex-col px-6 py-5">
        <p className="text-sm leading-relaxed text-ink/75">{trip.description}</p>
        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink/60">
          <div>
            <dt className="sr-only">Dates</dt>
            <dd>{formatDateRange(trip.start_date, trip.end_date)}</dd>
          </div>
          <div>
            <dt className="sr-only">Seats</dt>
            <dd>{trip.total_seats} seats in the group</dd>
          </div>
        </dl>
        <div className="mt-5 pt-1">
          <button type="button" onClick={onEnquire} className="btn-ghost text-sm">
            Enquire about this trip
          </button>
        </div>
      </div>
    </article>
  );
}
