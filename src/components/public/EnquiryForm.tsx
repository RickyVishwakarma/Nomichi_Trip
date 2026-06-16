"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { submitEnquiry, type EnquiryState } from "@/app/actions/leads";
import { GROUP_TYPES, PREFERRED_MONTHS } from "@/lib/constants";
import type { Trip } from "@/lib/types";
import { formatDateRange } from "@/lib/format";

const initialState: EnquiryState = { status: "idle" };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary w-full sm:w-auto" disabled={pending}>
      {pending ? "Sending your note" : "Send my enquiry"}
    </button>
  );
}

export function EnquiryForm({
  trips,
  tripId,
  onTripChange,
}: {
  trips: Trip[];
  tripId: string;
  onTripChange: (id: string) => void;
}) {
  const [state, formAction] = useActionState(submitEnquiry, initialState);

  if (state.status === "success") {
    return (
      <div className="card p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-olive/15 text-olive">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M5 13l4 4L19 7"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <h3 className="font-display text-2xl font-600 text-ink">Your note is with us</h3>
        <p className="mx-auto mt-2 max-w-sm text-ink/70">
          Thank you for reaching out. One of our team will read what you wrote and message
          you soon. We keep our groups small, so we take this slowly and personally.
        </p>
        <button
          className="btn-ghost mt-6"
          onClick={() => {
            // useActionState holds the success result, so a reload is the
            // simplest honest way back to a fresh, empty form.
            window.location.assign("/#enquiry");
          }}
        >
          Send another enquiry
        </button>
      </div>
    );
  }

  const err = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="card p-6 sm:p-8" noValidate>
      <h3 className="font-display text-2xl font-600 text-ink">Tell us about your trip</h3>
      <p className="mt-1 text-sm text-ink/60">
        Share a little about who is travelling and how you want it to feel. We read every
        word.
      </p>

      {state.status === "error" && state.message && (
        <p className="mt-4 rounded-xl bg-rust/10 px-4 py-3 text-sm text-rust" role="alert">
          {state.message}
        </p>
      )}

      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="sm:col-span-1">
          <label htmlFor="name" className="field-label">
            Your name
          </label>
          <input id="name" name="name" className="field-input" placeholder="Ananya Rao" />
          {err.name && <p className="field-error">{err.name}</p>}
        </div>

        <div className="sm:col-span-1">
          <label htmlFor="phone" className="field-label">
            Phone
          </label>
          <input
            id="phone"
            name="phone"
            inputMode="tel"
            className="field-input"
            placeholder="+91 98450 12345"
          />
          {err.phone && <p className="field-error">{err.phone}</p>}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="email" className="field-label">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            className="field-input"
            placeholder="you@example.com"
          />
          {err.email && <p className="field-error">{err.email}</p>}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="trip_id" className="field-label">
            Which trip
          </label>
          <select
            id="trip_id"
            name="trip_id"
            className="field-input"
            value={tripId}
            onChange={(e) => onTripChange(e.target.value)}
          >
            <option value="" disabled>
              Choose a trip
            </option>
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} · {formatDateRange(t.start_date, t.end_date)}
              </option>
            ))}
          </select>
          {err.trip_id && <p className="field-error">{err.trip_id}</p>}
        </div>

        <fieldset className="sm:col-span-2">
          <legend className="field-label">Who is travelling</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {GROUP_TYPES.map((g, i) => (
              <label
                key={g.value}
                className="flex cursor-pointer items-center justify-center rounded-xl border border-ink/15 bg-cream px-3 py-2.5 text-sm text-ink/80 transition has-[:checked]:border-rust has-[:checked]:bg-rust/10 has-[:checked]:text-ink"
              >
                <input
                  type="radio"
                  name="group_type"
                  value={g.value}
                  defaultChecked={i === 0}
                  className="sr-only"
                />
                {g.label}
              </label>
            ))}
          </div>
          {err.group_type && <p className="field-error">{err.group_type}</p>}
        </fieldset>

        <div className="sm:col-span-2">
          <label htmlFor="preferred_month" className="field-label">
            Preferred month
          </label>
          <select id="preferred_month" name="preferred_month" className="field-input" defaultValue="">
            <option value="" disabled>
              Pick a month
            </option>
            {PREFERRED_MONTHS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          {err.preferred_month && <p className="field-error">{err.preferred_month}</p>}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="hopes" className="field-label">
            What are you hoping this trip feels like
          </label>
          <textarea
            id="hopes"
            name="hopes"
            rows={4}
            className="field-input resize-none"
            placeholder="Slow mornings, good food, time to actually talk. Nothing rushed."
          />
          {err.hopes && <p className="field-error">{err.hopes}</p>}
        </div>
      </div>

      <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
        <p className="text-xs text-ink/50">
          We will only use this to plan your trip. No spam, no selling your details.
        </p>
        <SubmitButton />
      </div>
    </form>
  );
}
