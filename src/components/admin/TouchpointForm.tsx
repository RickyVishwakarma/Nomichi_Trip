"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { addTouchpoint, type TouchpointState } from "@/app/actions/leads";

const initialState: TouchpointState = { error: null };

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-ink text-sm" disabled={pending}>
      {pending ? "Saving" : "Log this call"}
    </button>
  );
}

// Add a timestamped note to the call log. Clears itself after a save.
export function TouchpointForm({ leadId }: { leadId: string }) {
  const [state, formAction] = useActionState(addTouchpoint, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    // Clear the inputs after a save that came back without an error.
    if (state.error === null) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-3">
      <input type="hidden" name="lead_id" value={leadId} />

      {state.error && (
        <p className="rounded-xl bg-rust/10 px-3 py-2 text-sm text-rust" role="alert">
          {state.error}
        </p>
      )}

      <div>
        <label htmlFor="note" className="field-label">
          What was said
        </label>
        <textarea
          id="note"
          name="note"
          rows={3}
          className="field-input resize-none"
          placeholder="Called, talked through the Spiti dates. Flexible within September."
        />
      </div>

      <div>
        <label htmlFor="next_action" className="field-label">
          Next action
        </label>
        <input
          id="next_action"
          name="next_action"
          className="field-input"
          placeholder="Send the day-by-day and the kit list."
        />
      </div>

      <SaveButton />
    </form>
  );
}
