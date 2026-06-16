import Link from "next/link";
import { createTrip } from "@/app/actions/trips";
import { TripForm } from "@/components/admin/TripForm";

export const metadata = { title: "New trip · Nomichi Trip Desk" };

export default function NewTripPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/admin/trips" className="text-sm text-ink/60 hover:text-ink">
        Back to trips
      </Link>
      <h1 className="mt-3 mb-6 font-display text-3xl font-700 text-ink">Add a trip</h1>
      <TripForm action={createTrip} submitLabel="Create trip" />
    </div>
  );
}
