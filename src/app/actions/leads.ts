"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  enquirySchema,
  ownerSchema,
  statusSchema,
  touchpointSchema,
} from "@/lib/validation";
import { LEAD_STATUS_LABELS } from "@/lib/constants";
import type { LeadStatus } from "@/lib/types";

// ---------------------------------------------------------------------------
// Public enquiry submission. Runs on the server and inserts via the
// service-role client, so the leads table is never exposed to the anon key.
// ---------------------------------------------------------------------------
export type EnquiryState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
};

export async function submitEnquiry(
  _prev: EnquiryState,
  formData: FormData
): Promise<EnquiryState> {
  const raw = {
    name: formData.get("name"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    trip_id: formData.get("trip_id"),
    group_type: formData.get("group_type"),
    preferred_month: formData.get("preferred_month"),
    hopes: formData.get("hopes") ?? "",
  };

  const parsed = enquirySchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return {
      status: "error",
      message: "Please check the highlighted fields.",
      fieldErrors,
    };
  }

  try {
    const admin = createAdminClient();

    // Guard against enquiries on a closed or missing trip.
    const { data: trip } = await admin
      .from("trips")
      .select("id, status")
      .eq("id", parsed.data.trip_id)
      .single();
    if (!trip || trip.status !== "open") {
      return {
        status: "error",
        message: "That trip is no longer open. Please pick another one.",
        fieldErrors: { trip_id: "This trip just closed." },
      };
    }

    const { data: lead, error } = await admin
      .from("leads")
      .insert({ ...parsed.data, status: "new" })
      .select("id")
      .single();
    if (error) throw error;

    await admin.from("lead_activity").insert({
      lead_id: lead.id,
      kind: "created",
      detail: "Lead came in from the enquiry form.",
    });

    revalidatePath("/admin/leads");
    revalidatePath("/admin");
    return { status: "success" };
  } catch {
    return {
      status: "error",
      message: "Something went wrong on our end. Please try again in a moment.",
    };
  }
}

// ---------------------------------------------------------------------------
// Admin actions. These run as the logged-in team member.
// ---------------------------------------------------------------------------

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in");
  return { supabase, userId: user.id };
}

export async function updateLeadStatus(formData: FormData) {
  const parsed = statusSchema.safeParse({
    lead_id: formData.get("lead_id"),
    status: formData.get("status"),
  });
  if (!parsed.success) return;

  const { supabase, userId } = await requireUser();
  const { error } = await supabase
    .from("leads")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.lead_id);
  if (error) return;

  await supabase.from("lead_activity").insert({
    lead_id: parsed.data.lead_id,
    actor_id: userId,
    kind: "status_changed",
    detail: `Moved to ${LEAD_STATUS_LABELS[parsed.data.status as LeadStatus]}.`,
  });

  revalidatePath(`/admin/leads/${parsed.data.lead_id}`);
  revalidatePath("/admin/leads");
  revalidatePath("/admin");
}

export async function assignOwner(formData: FormData) {
  const parsed = ownerSchema.safeParse({
    lead_id: formData.get("lead_id"),
    owner_id: formData.get("owner_id") ?? "",
  });
  if (!parsed.success) return;

  const { supabase, userId } = await requireUser();
  const ownerId = parsed.data.owner_id === "" ? null : parsed.data.owner_id;

  const { error } = await supabase
    .from("leads")
    .update({ owner_id: ownerId })
    .eq("id", parsed.data.lead_id);
  if (error) return;

  let detail = "Unassigned the lead.";
  if (ownerId) {
    const { data: owner } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", ownerId)
      .single();
    detail = `Assigned to ${owner?.full_name ?? "a team member"}.`;
  }

  await supabase.from("lead_activity").insert({
    lead_id: parsed.data.lead_id,
    actor_id: userId,
    kind: "owner_changed",
    detail,
  });

  revalidatePath(`/admin/leads/${parsed.data.lead_id}`);
  revalidatePath("/admin/leads");
}

export type TouchpointState = { error: string | null };

export async function addTouchpoint(
  _prev: TouchpointState,
  formData: FormData
): Promise<TouchpointState> {
  const parsed = touchpointSchema.safeParse({
    lead_id: formData.get("lead_id"),
    note: formData.get("note"),
    next_action: formData.get("next_action") ?? "",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please write a note." };
  }

  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("touchpoints").insert({
    lead_id: parsed.data.lead_id,
    author_id: userId,
    note: parsed.data.note,
    next_action: parsed.data.next_action,
  });
  if (error) return { error: "Could not save the note. Try again." };

  await supabase.from("lead_activity").insert({
    lead_id: parsed.data.lead_id,
    actor_id: userId,
    kind: "note_added",
    detail: "Logged a call note.",
  });

  revalidatePath(`/admin/leads/${parsed.data.lead_id}`);
  return { error: null };
}
