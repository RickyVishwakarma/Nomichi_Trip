import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getActivity,
  getLead,
  getProfiles,
  getTouchpoints,
} from "@/lib/queries";
import { StatusControl } from "@/components/admin/StatusControl";
import { OwnerControl } from "@/components/admin/OwnerControl";
import { TouchpointForm } from "@/components/admin/TouchpointForm";
import { AIPanel } from "@/components/admin/AIPanel";
import { GROUP_TYPE_LABELS } from "@/lib/constants";
import { formatDate, timeAgo } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lead = await getLead(id);
  if (!lead) notFound();

  const [touchpoints, activity, profiles] = await Promise.all([
    getTouchpoints(id),
    getActivity(id),
    getProfiles(),
  ]);

  // Clean phone for tel: and a WhatsApp deep link the associate can click.
  const cleanPhone = lead.phone.replace(/[^0-9+]/g, "");
  const waNumber = cleanPhone.replace(/^\+/, "");

  return (
    <div>
      <Link href="/admin/leads" className="text-sm text-ink/60 hover:text-ink">
        Back to leads
      </Link>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-700 text-ink">{lead.name}</h1>
          <p className="mt-1 text-ink/60">
            Enquired {timeAgo(lead.created_at)} about{" "}
            <span className="text-ink/80">{lead.trip?.name ?? "no specific trip"}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <a href={`tel:${cleanPhone}`} className="btn-ghost text-sm">
            Call
          </a>
          <a
            href={`https://wa.me/${waNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary text-sm"
          >
            WhatsApp
          </a>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: the heart of the work */}
        <div className="space-y-6 lg:col-span-2">
          {/* Pipeline */}
          <section className="card p-5">
            <h2 className="font-display text-lg font-600 text-ink">Pipeline</h2>
            <p className="mt-1 text-sm text-ink/55">Move the lead as the conversation moves.</p>
            <div className="mt-4">
              <StatusControl leadId={lead.id} current={lead.status} />
            </div>
          </section>

          {/* What the traveller sent */}
          <section className="card p-5">
            <h2 className="font-display text-lg font-600 text-ink">What they told us</h2>
            <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
              <Detail label="Phone" value={lead.phone} />
              <Detail label="Email" value={lead.email} />
              <Detail label="Trip" value={lead.trip?.name ?? "Not selected"} />
              <Detail label="Group" value={GROUP_TYPE_LABELS[lead.group_type]} />
              <Detail label="Preferred month" value={lead.preferred_month} />
              <Detail label="Came in" value={formatDate(lead.created_at)} />
            </dl>
            <div className="mt-5 rounded-xl bg-sand/15 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-ink/50">
                What they hope it feels like
              </p>
              <p className="mt-1.5 leading-relaxed text-ink/85">
                {lead.hopes || "They did not write anything here."}
              </p>
            </div>
          </section>

          {/* Call log */}
          <section className="card p-5">
            <h2 className="font-display text-lg font-600 text-ink">Call log</h2>
            <p className="mt-1 text-sm text-ink/55">
              Every touchpoint, timestamped. This is how nothing slips.
            </p>

            <div className="mt-4">
              <TouchpointForm leadId={lead.id} />
            </div>

            <div className="mt-6 space-y-4">
              {touchpoints.length === 0 ? (
                <p className="text-sm text-ink/45">No calls logged yet.</p>
              ) : (
                touchpoints.map((tp) => (
                  <div key={tp.id} className="border-l-2 border-rust/30 pl-4">
                    <div className="flex items-center gap-2 text-xs text-ink/45">
                      <span>{tp.author?.full_name ?? "Team"}</span>
                      <span>·</span>
                      <span title={formatDate(tp.created_at)}>{timeAgo(tp.created_at)}</span>
                    </div>
                    <p className="mt-1 leading-relaxed text-ink/85">{tp.note}</p>
                    {tp.next_action && (
                      <p className="mt-1 text-sm text-olive">
                        Next: {tp.next_action}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right: owner, AI, timeline */}
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="font-display text-lg font-600 text-ink">Owner</h2>
            <p className="mt-1 mb-3 text-sm text-ink/55">Who is responsible for this lead.</p>
            <OwnerControl
              leadId={lead.id}
              currentOwnerId={lead.owner_id}
              profiles={profiles.map((p) => ({ id: p.id, full_name: p.full_name }))}
            />
          </section>

          <AIPanel leadId={lead.id} />

          <section className="card p-5">
            <h2 className="font-display text-lg font-600 text-ink">Activity</h2>
            <ul className="mt-4 space-y-3">
              {activity.map((a) => (
                <li key={a.id} className="flex gap-3 text-sm">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ink/30" />
                  <span className="text-ink/70">
                    {a.detail}
                    <span className="block text-xs text-ink/40">
                      {a.actor?.full_name ? `${a.actor.full_name} · ` : ""}
                      {timeAgo(a.created_at)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-ink/45">{label}</dt>
      <dd className="mt-0.5 text-ink/85">{value}</dd>
    </div>
  );
}
