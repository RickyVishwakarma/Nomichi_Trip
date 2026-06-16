import Link from "next/link";
import { getAllTrips } from "@/lib/queries";
import { formatDateRange, formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Trips · Nomichi Trip Desk" };

export default async function TripsPage() {
  const trips = await getAllTrips();

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-700 text-ink">Trips</h1>
          <p className="mt-1 text-ink/60">
            Create and edit the journeys travellers can enquire about.
          </p>
        </div>
        <Link href="/admin/trips/new" className="btn-primary text-sm">
          Add a trip
        </Link>
      </div>

      {trips.length === 0 ? (
        <div className="card p-12 text-center">
          <h3 className="font-display text-xl font-600 text-ink">No trips yet</h3>
          <p className="mx-auto mt-2 max-w-sm text-ink/60">
            Add your first trip and it will appear on the public page straight away, ready
            for enquiries.
          </p>
          <Link href="/admin/trips/new" className="btn-primary mt-5 text-sm">
            Add a trip
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {trips.map((trip) => (
            <Link
              key={trip.id}
              href={`/admin/trips/${trip.id}`}
              className="card block p-5 transition-shadow hover:shadow-lg"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-600 text-ink">{trip.name}</h3>
                  <p className="text-sm text-ink/55">{trip.destination}</p>
                </div>
                <span
                  className={`chip ${
                    trip.status === "open"
                      ? "bg-olive/15 text-olive ring-1 ring-olive/30"
                      : "bg-ink/10 text-ink/55 ring-1 ring-ink/15"
                  }`}
                >
                  {trip.status === "open" ? "Open" : "Closed"}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink/60">
                <span>{formatDateRange(trip.start_date, trip.end_date)}</span>
                <span>{formatPrice(trip.price_inr)} incl GST</span>
                <span>{trip.total_seats} seats</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
