import Link from "next/link";
import { weekLabel } from "@/lib/nfl";
import { weekSearch, type WeekRef } from "@/lib/weeks";

export function WeekPager({
  path,
  year,
  week,
  seasonType,
  weekTitle,
  neighbors,
}: {
  path: string;
  year: number;
  week: number;
  seasonType: number;
  weekTitle: string;
  neighbors?: { prev: WeekRef | null; next: WeekRef | null };
}) {
  const prev = neighbors
    ? neighbors.prev
    : week > 1
      ? { seasonYear: year, weekNumber: week - 1, seasonType }
      : null;
  const next = neighbors
    ? neighbors.next
    : week < 22
      ? { seasonYear: year, weekNumber: week + 1, seasonType }
      : null;
  const btn =
    "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md border border-line bg-card px-2 text-base hover:border-gold sm:min-w-0 sm:px-4";

  return (
    <div className="mb-4 flex items-center justify-between gap-2 sm:mb-6 sm:gap-3">
      {prev ? (
        <Link
          className={btn}
          href={`${path}?${weekSearch(prev.seasonYear, prev.weekNumber, prev.seasonType)}`}
        >
          <span className="sm:hidden" aria-hidden>
            ←
          </span>
          <span className="sr-only sm:hidden">Previous, {shortWeekLabel(prev)}</span>
          <span className="hidden sm:inline">← {shortWeekLabel(prev)}</span>
        </Link>
      ) : (
        <span className="min-w-11 shrink-0" />
      )}
      <h1 className="min-w-0 flex-1 font-serif text-center text-2xl leading-tight text-white sm:text-3xl md:text-4xl">
        <span className="block">{year}</span>
        <span className="block">{weekTitle}</span>
      </h1>
      {next ? (
        <Link
          className={btn}
          href={`${path}?${weekSearch(next.seasonYear, next.weekNumber, next.seasonType)}`}
        >
          <span className="sm:hidden" aria-hidden>
            →
          </span>
          <span className="sr-only sm:hidden">Next, {shortWeekLabel(next)}</span>
          <span className="hidden sm:inline">{shortWeekLabel(next)} →</span>
        </Link>
      ) : (
        <span className="min-w-11 shrink-0" />
      )}
    </div>
  );
}

function shortWeekLabel(week: WeekRef) {
  const label = weekLabel(week.weekNumber, week.seasonType);
  return label.replace("Preseason ", "Pre ").replace("Playoffs ", "Playoffs ");
}
