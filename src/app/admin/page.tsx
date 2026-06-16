import Link from "next/link";
import { getDashboard } from "@/lib/queries";
import { LEAD_STATUSES, LEAD_STATUS_STYLES } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const metadata = { title: "Overview · Nomichi Trip Desk" };

// The morning glance: total leads, count by stage, and leads per trip.
export default async function DashboardPage() {
  const data = await getDashboard();
  const maxPerTrip = Math.max(1, ...data.perTrip.map((t) => t.count));

  return (
    <div>
      <div className="mb-7">
        <h1 className="font-display text-3xl font-700 text-ink">Good morning</h1>
        <p className="mt-1 text-ink/60">Here is where the desk stands today.</p>
      </div>

      {/* Top numbers */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Total leads" value={data.totalLeads} />
        <Stat label="In the pipeline" value={data.byStatus.new + data.byStatus.contacted + data.byStatus.qualified + data.byStatus.vibe_check_sent} />
        <Stat label="Confirmed" value={data.byStatus.confirmed} accent />
        <Stat label="Open trips" value={data.openTrips} />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* By stage */}
        <section className="card p-6">
          <h2 className="font-display text-xl font-600 text-ink">By pipeline stage</h2>
          <p className="mt-1 text-sm text-ink/55">Who is sitting where right now.</p>
          <ul className="mt-5 space-y-2.5">
            {LEAD_STATUSES.map((s) => (
              <li key={s.value}>
                <Link
                  href={`/admin/leads?status=${s.value}`}
                  className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-ink/5"
                >
                  <span className={`chip ${LEAD_STATUS_STYLES[s.value]}`}>{s.label}</span>
                  <span className="font-display text-lg font-600 text-ink">
                    {data.byStatus[s.value]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Per trip */}
        <section className="card p-6">
          <h2 className="font-display text-xl font-600 text-ink">Leads per trip</h2>
          <p className="mt-1 text-sm text-ink/55">Where the interest is landing.</p>
          {data.perTrip.length === 0 ? (
            <p className="mt-5 text-sm text-ink/50">No leads yet.</p>
          ) : (
            <ul className="mt-5 space-y-3.5">
              {data.perTrip.map((t) => (
                <li key={t.trip}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="text-ink/80">{t.trip}</span>
                    <span className="font-medium text-ink">{t.count}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-ink/5">
                    <div
                      className="h-full rounded-full bg-rust"
                      style={{ width: `${(t.count / maxPerTrip) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/admin/leads" className="btn-ink">
          Work the leads
        </Link>
        <Link href="/admin/trips/new" className="btn-ghost">
          Add a trip
        </Link>
      </div>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className={`card p-5 ${accent ? "bg-olive text-cream" : ""}`}>
      <p className={`text-sm ${accent ? "text-cream/80" : "text-ink/55"}`}>{label}</p>
      <p className={`mt-1 font-display text-3xl font-700 ${accent ? "text-cream" : "text-ink"}`}>
        {value}
      </p>
    </div>
  );
}
