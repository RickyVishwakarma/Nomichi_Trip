import Link from "next/link";
import { notFound } from "next/navigation";
import { getTrip } from "@/lib/queries";
import { updateTrip } from "@/app/actions/trips";
import { TripForm } from "@/components/admin/TripForm";

export const dynamic = "force-dynamic";

export default async function EditTripPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const trip = await getTrip(id);
  if (!trip) notFound();

  // Bind the trip id into the update action so the form keeps the same
  // (prev, formData) shape as the create form.
  const action = updateTrip.bind(null, trip.id);

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/admin/trips" className="text-sm text-ink/60 hover:text-ink">
        Back to trips
      </Link>
      <h1 className="mt-3 mb-6 font-display text-3xl font-700 text-ink">Edit trip</h1>
      <TripForm action={action} trip={trip} submitLabel="Save changes" />
    </div>
  );
}
