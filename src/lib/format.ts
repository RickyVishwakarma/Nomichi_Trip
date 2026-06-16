// Small, shared formatting helpers. Kept pure so they work on server and client.

// Money: whole rupees, Indian grouping, GST already included in the number.
const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatPrice(rupees: number): string {
  return inr.format(rupees);
}

// "12 Sep 2026"
export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// "12 to 20 Sep 2026" or "28 Sep to 3 Oct 2026" — note the brief asks us to
// avoid em-dashes, so ranges read with the word "to".
export function formatDateRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${startIso} to ${endIso}`;
  }
  const sameYear = start.getFullYear() === end.getFullYear();
  const sameMonth = sameYear && start.getMonth() === end.getMonth();

  const day = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric" });
  const dayMonth = (d: Date) =>
    d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  const full = (d: Date) =>
    d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  if (sameMonth) return `${day(start)} to ${full(end)}`;
  if (sameYear) return `${dayMonth(start)} to ${full(end)}`;
  return `${full(start)} to ${full(end)}`;
}

// "2 days ago", "just now" — for the call log and activity timeline.
export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const seconds = Math.round((Date.now() - then) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return formatDate(iso);
}
