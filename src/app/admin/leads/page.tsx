import Link from "next/link";
import { getLeads, getProfiles, getAllTrips, type LeadFilters as Filters } from "@/lib/queries";
import { LeadFilters } from "@/components/admin/LeadFilters";
import { StatusBadge } from "@/components/StatusBadge";
import { GROUP_TYPE_LABELS } from "@/lib/constants";
import { timeAgo } from "@/lib/format";
import type { LeadStatus } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Leads · Nomichi Trip Desk" };

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const filters: Filters = {
    q: sp.q,
    status: (sp.status as LeadStatus | "all") ?? "all",
    trip: sp.trip ?? "all",
    owner: sp.owner ?? "all",
  };

  const [leads, trips, profiles] = await Promise.all([
    getLeads(filters),
    getAllTrips(),
    getProfiles(),
  ]);

  // Keep current filters on the CSV export link so it exports what you see.
  const exportQuery = new URLSearchParams(
    Object.entries(sp).filter(([, v]) => v) as [string, string][]
  ).toString();

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-700 text-ink">Leads</h1>
          <p className="mt-1 text-ink/60">
            {leads.length} {leads.length === 1 ? "lead" : "leads"} match your view. Pick who
            to call next.
          </p>
        </div>
        <a
          href={`/api/leads/export${exportQuery ? `?${exportQuery}` : ""}`}
          className="btn-ghost text-sm"
        >
          Export CSV
        </a>
      </div>

      <LeadFilters
        trips={trips.map((t) => ({ id: t.id, name: t.name }))}
        profiles={profiles.map((p) => ({ id: p.id, full_name: p.full_name }))}
      />

      {leads.length === 0 ? (
        <div className="card p-12 text-center">
          <h3 className="font-display text-xl font-600 text-ink">No leads here yet</h3>
          <p className="mx-auto mt-2 max-w-sm text-ink/60">
            Either nothing matches these filters, or no enquiries have come in. New
            enquiries from the public page land here straight away.
          </p>
        </div>
      ) : (
        <>
          {/* Table on larger screens */}
          <div className="card hidden overflow-hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink/10 bg-sand/15 text-xs uppercase tracking-wide text-ink/55">
                <tr>
                  <th className="px-5 py-3 font-medium">Traveller</th>
                  <th className="px-5 py-3 font-medium">Trip</th>
                  <th className="px-5 py-3 font-medium">Group</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Owner</th>
                  <th className="px-5 py-3 font-medium">Came in</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={lead.id} className="border-b border-ink/5 last:border-0 hover:bg-cream">
                    <td className="px-5 py-3">
                      <Link href={`/admin/leads/${lead.id}`} className="font-medium text-ink hover:text-rust">
                        {lead.name}
                      </Link>
                      <p className="text-xs text-ink/50">{lead.email}</p>
                    </td>
                    <td className="px-5 py-3 text-ink/70">{lead.trip?.name ?? "No trip"}</td>
                    <td className="px-5 py-3 text-ink/70">{GROUP_TYPE_LABELS[lead.group_type]}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={lead.status} />
                    </td>
                    <td className="px-5 py-3 text-ink/70">
                      {lead.owner?.full_name ?? <span className="text-ink/35">Unassigned</span>}
                    </td>
                    <td className="px-5 py-3 text-ink/50">{timeAgo(lead.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards on mobile */}
          <div className="space-y-3 md:hidden">
            {leads.map((lead) => (
              <Link
                key={lead.id}
                href={`/admin/leads/${lead.id}`}
                className="card block p-4 active:bg-cream"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-ink">{lead.name}</p>
                    <p className="text-xs text-ink/50">{lead.email}</p>
                  </div>
                  <StatusBadge status={lead.status} />
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/55">
                  <span>{lead.trip?.name ?? "No trip"}</span>
                  <span>{GROUP_TYPE_LABELS[lead.group_type]}</span>
                  <span>{lead.owner?.full_name ?? "Unassigned"}</span>
                  <span>{timeAgo(lead.created_at)}</span>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
