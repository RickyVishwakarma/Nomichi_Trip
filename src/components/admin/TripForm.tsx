"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import type { TripState } from "@/app/actions/trips";
import type { Trip } from "@/lib/types";
import { TRIP_STATUSES } from "@/lib/constants";

const initialState: TripState = { error: null };

function SaveButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary" disabled={pending}>
      {pending ? "Saving" : label}
    </button>
  );
}

// Shared create/edit form for a trip. The parent passes the right server
// action (create or update) and, when editing, the existing trip values.
export function TripForm({
  action,
  trip,
  submitLabel,
}: {
  action: (prev: TripState, formData: FormData) => Promise<TripState>;
  trip?: Trip;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initialState);
  const err = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="card p-6 sm:p-8" noValidate>
      {state.error && (
        <p className="mb-5 rounded-xl bg-rust/10 px-4 py-3 text-sm text-rust" role="alert">
          {state.error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="name" className="field-label">
            Trip name
          </label>
          <input id="name" name="name" className="field-input" defaultValue={trip?.name} placeholder="Slow Spiti" />
          {err.name && <p className="field-error">{err.name}</p>}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="destination" className="field-label">
            Destination
          </label>
          <input
            id="destination"
            name="destination"
            className="field-input"
            defaultValue={trip?.destination}
            placeholder="Spiti Valley, Himachal Pradesh"
          />
          {err.destination && <p className="field-error">{err.destination}</p>}
        </div>

        <div>
          <label htmlFor="start_date" className="field-label">
            Start date
          </label>
          <input
            id="start_date"
            name="start_date"
            type="date"
            className="field-input"
            defaultValue={trip?.start_date}
          />
          {err.start_date && <p className="field-error">{err.start_date}</p>}
        </div>

        <div>
          <label htmlFor="end_date" className="field-label">
            End date
          </label>
          <input
            id="end_date"
            name="end_date"
            type="date"
            className="field-input"
            defaultValue={trip?.end_date}
          />
          {err.end_date && <p className="field-error">{err.end_date}</p>}
        </div>

        <div>
          <label htmlFor="price_inr" className="field-label">
            Price in rupees, including GST
          </label>
          <input
            id="price_inr"
            name="price_inr"
            type="number"
            min={0}
            className="field-input"
            defaultValue={trip?.price_inr}
            placeholder="68500"
          />
          {err.price_inr && <p className="field-error">{err.price_inr}</p>}
        </div>

        <div>
          <label htmlFor="total_seats" className="field-label">
            Total seats
          </label>
          <input
            id="total_seats"
            name="total_seats"
            type="number"
            min={0}
            className="field-input"
            defaultValue={trip?.total_seats}
            placeholder="12"
          />
          {err.total_seats && <p className="field-error">{err.total_seats}</p>}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="status" className="field-label">
            Status
          </label>
          <select id="status" name="status" className="field-input" defaultValue={trip?.status ?? "open"}>
            {TRIP_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-ink/45">
            Open trips show on the public page. Closed trips do not.
          </p>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="description" className="field-label">
            Short description
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            className="field-input resize-none"
            defaultValue={trip?.description}
            placeholder="Cold desert mornings, monasteries on the ridge, and long quiet drives."
          />
          {err.description && <p className="field-error">{err.description}</p>}
        </div>
      </div>

      <div className="mt-7 flex items-center gap-3">
        <SaveButton label={submitLabel} />
        <Link href="/admin/trips" className="btn-ghost">
          Cancel
        </Link>
      </div>
    </form>
  );
}
