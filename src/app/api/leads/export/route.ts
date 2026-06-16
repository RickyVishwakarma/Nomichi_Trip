import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getLeads, type LeadFilters } from "@/lib/queries";
import { GROUP_TYPE_LABELS, LEAD_STATUS_LABELS } from "@/lib/constants";
import type { LeadStatus } from "@/lib/types";

// CSV export of leads (stretch goal). Honours the same filters as the list,
// so you export exactly what you are looking at. Authenticated only.
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new NextResponse("Unauthorised", { status: 401 });

  const sp = request.nextUrl.searchParams;
  const filters: LeadFilters = {
    q: sp.get("q") ?? undefined,
    status: (sp.get("status") as LeadStatus | "all") ?? "all",
    trip: sp.get("trip") ?? "all",
    owner: sp.get("owner") ?? "all",
  };

  const leads = await getLeads(filters);

  const headers = [
    "Name",
    "Phone",
    "Email",
    "Trip",
    "Group",
    "Preferred month",
    "Status",
    "Owner",
    "Hopes",
    "Created",
  ];

  // Quote every field and escape inner quotes so commas and newlines in the
  // free-text "hopes" never break the file.
  const esc = (v: string) => `"${String(v ?? "").replace(/"/g, '""')}"`;

  const rows = leads.map((l) =>
    [
      l.name,
      l.phone,
      l.email,
      l.trip?.name ?? "",
      GROUP_TYPE_LABELS[l.group_type],
      l.preferred_month,
      LEAD_STATUS_LABELS[l.status],
      l.owner?.full_name ?? "",
      l.hopes,
      new Date(l.created_at).toISOString(),
    ]
      .map(esc)
      .join(",")
  );

  const csv = [headers.map(esc).join(","), ...rows].join("\r\n");
  const today = new Date().toISOString().slice(0, 10);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="nomichi-leads-${today}.csv"`,
    },
  });
}
