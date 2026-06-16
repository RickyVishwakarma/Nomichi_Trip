import "server-only";
import { createClient } from "@/lib/supabase/server";
import type {
  Lead,
  LeadActivity,
  LeadStatus,
  LeadWithRelations,
  Profile,
  Touchpoint,
  Trip,
} from "@/lib/types";

// ---------------------------------------------------------------------------
// Read helpers used by Server Components. All queries run as the current user
// (or anon, for the public page) and are governed by RLS.
// ---------------------------------------------------------------------------

// Public page: only open trips, soonest first.
export async function getOpenTrips(): Promise<Trip[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trips")
    .select("*")
    .eq("status", "open")
    .order("start_date", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

// Admin: every trip, newest first.
export async function getAllTrips(): Promise<Trip[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trips")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getTrip(id: string): Promise<Trip | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("trips").select("*").eq("id", id).single();
  if (error) return null;
  return data;
}

export interface LeadFilters {
  q?: string;
  status?: LeadStatus | "all";
  trip?: string | "all";
  owner?: string | "all" | "unassigned";
}

// Admin lead list with search and filters.
export async function getLeads(filters: LeadFilters = {}): Promise<LeadWithRelations[]> {
  const supabase = await createClient();
  let query = supabase
    .from("leads")
    .select(
      `*, trip:trips ( id, name, destination ), owner:profiles ( id, full_name )`
    )
    .order("created_at", { ascending: false });

  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters.trip && filters.trip !== "all") {
    query = query.eq("trip_id", filters.trip);
  }
  if (filters.owner === "unassigned") {
    query = query.is("owner_id", null);
  } else if (filters.owner && filters.owner !== "all") {
    query = query.eq("owner_id", filters.owner);
  }
  if (filters.q && filters.q.trim()) {
    // Strip characters that have special meaning in a PostgREST `or` filter
    // (comma separates conditions, parens group, * is the wildcard) so a
    // search like "a, b" or "(test)" cannot break the query.
    const clean = filters.q.trim().replace(/[,()*]/g, " ").trim();
    if (clean) {
      const term = `%${clean}%`;
      query = query.or(`name.ilike.${term},email.ilike.${term},phone.ilike.${term}`);
    }
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as LeadWithRelations[];
}

export async function getLead(id: string): Promise<LeadWithRelations | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("leads")
    .select(`*, trip:trips ( id, name, destination ), owner:profiles ( id, full_name )`)
    .eq("id", id)
    .single();
  if (error) return null;
  return data as unknown as LeadWithRelations;
}

export async function getTouchpoints(leadId: string): Promise<Touchpoint[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("touchpoints")
    .select(`*, author:profiles ( id, full_name )`)
    .eq("lead_id", leadId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as Touchpoint[];
}

export async function getActivity(leadId: string): Promise<LeadActivity[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lead_activity")
    .select(`*, actor:profiles ( id, full_name )`)
    .eq("lead_id", leadId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as LeadActivity[];
}

export async function getProfiles(): Promise<Profile[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("full_name", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return data;
}

// Dashboard numbers: totals, count by stage, leads per trip.
export interface DashboardData {
  totalLeads: number;
  byStatus: Record<LeadStatus, number>;
  perTrip: { trip: string; count: number }[];
  openTrips: number;
}

export async function getDashboard(): Promise<DashboardData> {
  const supabase = await createClient();

  const [{ data: leads }, { data: trips }] = await Promise.all([
    supabase.from("leads").select("status, trip:trips ( name )"),
    supabase.from("trips").select("id, name, status"),
  ]);

  const byStatus: Record<LeadStatus, number> = {
    new: 0,
    contacted: 0,
    qualified: 0,
    vibe_check_sent: 0,
    confirmed: 0,
    not_a_fit: 0,
  };
  const perTripMap = new Map<string, number>();

  for (const row of (leads ?? []) as unknown as {
    status: LeadStatus;
    trip: { name: string } | { name: string }[] | null;
  }[]) {
    byStatus[row.status] = (byStatus[row.status] ?? 0) + 1;
    // Supabase types a to-one join as an array; normalise to one row.
    const trip = Array.isArray(row.trip) ? row.trip[0] : row.trip;
    const name = trip?.name ?? "No trip selected";
    perTripMap.set(name, (perTripMap.get(name) ?? 0) + 1);
  }

  // Make sure every trip shows, even with zero leads.
  for (const t of (trips ?? []) as Trip[]) {
    if (!perTripMap.has(t.name)) perTripMap.set(t.name, 0);
  }

  const perTrip = Array.from(perTripMap.entries())
    .map(([trip, count]) => ({ trip, count }))
    .sort((a, b) => b.count - a.count);

  return {
    totalLeads: (leads ?? []).length,
    byStatus,
    perTrip,
    openTrips: ((trips ?? []) as Trip[]).filter((t) => t.status === "open").length,
  };
}

export type { Lead, Trip };
