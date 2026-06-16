import Link from "next/link";

// The Nomichi wordmark. A small rust dot stands in for the brand mark so we
// stay recognisably on-brand without shipping a logo file.
export function Wordmark({ href = "/", subtle = false }: { href?: string; subtle?: boolean }) {
  return (
    <Link href={href} className="group inline-flex items-baseline gap-2">
      <span className="font-display text-xl font-700 tracking-tight text-ink">
        nomichi
      </span>
      <span
        className={`h-1.5 w-1.5 translate-y-[-2px] rounded-full bg-rust transition-transform group-hover:scale-125 ${
          subtle ? "opacity-70" : ""
        }`}
        aria-hidden
      />
    </Link>
  );
}
