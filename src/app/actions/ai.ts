"use server";

import { createClient } from "@/lib/supabase/server";
import { draftWhatsApp, readVibe, summariseCallLog } from "@/lib/ai";

// Server actions that wrap the AI helpers. They confirm the caller is signed
// in, fetch the data they need, then call the model server-side. The browser
// never sees the API key or the prompt.

async function loadLeadAndTrip(leadId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: lead } = await supabase.from("leads").select("*").eq("id", leadId).single();
  if (!lead) return null;

  let trip = null;
  if (lead.trip_id) {
    const { data } = await supabase.from("trips").select("*").eq("id", lead.trip_id).single();
    trip = data;
  }
  return { supabase, lead, trip };
}

export async function generateWhatsApp(leadId: string) {
  const ctx = await loadLeadAndTrip(leadId);
  if (!ctx) return { ok: false, text: "Please sign in again." };
  return draftWhatsApp(ctx.lead, ctx.trip);
}

export async function generateVibe(leadId: string) {
  const ctx = await loadLeadAndTrip(leadId);
  if (!ctx) return { ok: false, text: "Please sign in again." };
  return readVibe(ctx.lead, ctx.trip);
}

export async function summariseLead(leadId: string) {
  const ctx = await loadLeadAndTrip(leadId);
  if (!ctx) return { ok: false, text: "Please sign in again." };

  const { data: notes } = await ctx.supabase
    .from("touchpoints")
    .select("note, next_action, created_at")
    .eq("lead_id", leadId)
    .order("created_at", { ascending: true });

  return summariseCallLog(notes ?? []);
}
