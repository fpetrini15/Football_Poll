import Link from "next/link";

export function SeasonPicker({
  years,
  year,
  hrefFor,
}: {
  years: number[];
  year: number;
  hrefFor: (year: number) => string;
}) {
  if (years.length < 2) return null;

  return (
    <nav aria-label="Season" className="mb-4 flex flex-wrap items-center justify-center gap-2">
      <span className="text-sm font-medium uppercase tracking-wide text-white/75">Season</span>
      {years.map((option) => {
        const active = option === year;
        return (
          <Link
            key={option}
            href={hrefFor(option)}
            aria-current={active ? "page" : undefined}
            className={
              active
                ? "rounded-md border-2 border-gold bg-paper px-3.5 py-1.5 text-base font-semibold text-forest"
                : "rounded-md border border-white/45 bg-forest/20 px-3.5 py-1.5 text-base text-white hover:border-gold hover:bg-forest/35"
            }
          >
            {option}
          </Link>
        );
      })}
    </nav>
  );
}
