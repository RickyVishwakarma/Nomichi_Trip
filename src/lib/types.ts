// Domain types. These mirror the database schema in supabase/schema.sql.
// Kept hand-written (rather than generated) so they are easy to read and
// explain, and so the app has one clear source of truth for its shapes.

export type TripStatus = "open" | "closed";

export type GroupType = "solo" | "friends" | "couple" | "family";

export type LeadStatus =
  | "new"
  | "contacted"
  | "qualified"
  | "vibe_check_sent"
  | "confirmed"
  | "not_a_fit";

export interface Trip {
  id: string;
  name: string;
  destination: string;
  start_date: string; // ISO date (YYYY-MM-DD)
  end_date: string;
  price_inr: number; // including GST, whole rupees
  total_seats: number;
  status: TripStatus;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email: string;
  trip_id: string | null;
  group_type: GroupType;
  preferred_month: string;
  hopes: string;
  status: LeadStatus;
  owner_id: string | null;
  created_at: string;
  updated_at: string;
}

// A lead joined with its trip and owner, as the admin views need it.
export interface LeadWithRelations extends Lead {
  trip: Pick<Trip, "id" | "name" | "destination"> | null;
  owner: Pick<Profile, "id" | "full_name"> | null;
}

export interface Touchpoint {
  id: string;
  lead_id: string;
  author_id: string | null;
  note: string;
  next_action: string;
  created_at: string;
  author?: Pick<Profile, "id" | "full_name"> | null;
}

export interface LeadActivity {
  id: string;
  lead_id: string;
  actor_id: string | null;
  kind: "created" | "status_changed" | "owner_changed" | "note_added";
  detail: string;
  created_at: string;
  actor?: Pick<Profile, "id" | "full_name"> | null;
}
