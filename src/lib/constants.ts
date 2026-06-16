import type { GroupType, LeadStatus, TripStatus } from "./types";

// The pipeline, in order. Labels are written in the Nomichi voice
// (sentence case, no shouting). new -> ... -> confirmed, with not_a_fit
// as the graceful exit.
export const LEAD_STATUSES: { value: LeadStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "qualified", label: "Qualified" },
  { value: "vibe_check_sent", label: "Vibe check sent" },
  { value: "confirmed", label: "Confirmed" },
  { value: "not_a_fit", label: "Not a fit" },
];

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = Object.fromEntries(
  LEAD_STATUSES.map((s) => [s.value, s.label])
) as Record<LeadStatus, string>;

// Tailwind class sets for each status chip. Calm, on-brand colours.
export const LEAD_STATUS_STYLES: Record<LeadStatus, string> = {
  new: "bg-sand/40 text-ink ring-1 ring-sand",
  contacted: "bg-yellow/30 text-ink ring-1 ring-yellow/70",
  qualified: "bg-olive/15 text-olive ring-1 ring-olive/30",
  vibe_check_sent: "bg-rust/15 text-rust ring-1 ring-rust/30",
  confirmed: "bg-olive text-cream ring-1 ring-olive",
  not_a_fit: "bg-ink/10 text-ink/60 ring-1 ring-ink/15",
};

export const GROUP_TYPES: { value: GroupType; label: string }[] = [
  { value: "solo", label: "Solo" },
  { value: "friends", label: "Friends" },
  { value: "couple", label: "Couple" },
  { value: "family", label: "Family" },
];

export const GROUP_TYPE_LABELS: Record<GroupType, string> = Object.fromEntries(
  GROUP_TYPES.map((g) => [g.value, g.label])
) as Record<GroupType, string>;

export const TRIP_STATUSES: { value: TripStatus; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
];

export const PREFERRED_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
  "I am flexible",
];
