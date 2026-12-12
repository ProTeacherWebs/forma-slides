import Link from "next/link";

export function BrandMark({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 text-ink transition-opacity hover:opacity-85 whitespace-nowrap"
    >
      <span
        aria-hidden="true"
        className="grid h-7 w-7 grid-cols-2 grid-rows-2 gap-0.5 rounded-[6px] border border-hairline bg-surface p-1"
      >
        <span className="rounded-[2px] bg-ink" />
        <span className="rounded-[2px] bg-[var(--accent-primary)]" />
        <span className="col-span-2 rounded-[2px] bg-ink/80" />
      </span>
      <span className="text-[17px] font-semibold tracking-tight">Forma</span>
    </Link>
  );
}
