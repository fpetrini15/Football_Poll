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
    "rounded-md border border-line bg-card px-4 py-2 text-base hover:border-gold";

  return (
    <div className="mb-6 flex items-center justify-between gap-3">
      {prev ? (
        <Link
          className={btn}
          href={`${path}?${weekSearch(prev.seasonYear, prev.weekNumber, prev.seasonType)}`}
        >
          ← {shortWeekLabel(prev)}
        </Link>
      ) : (
        <span />
      )}
      <h1 className="font-serif text-center text-3xl leading-tight text-white sm:text-4xl">
        <span className="block">{year}</span>
        <span className="block">{weekTitle}</span>
      </h1>
      {next ? (
        <Link
          className={btn}
          href={`${path}?${weekSearch(next.seasonYear, next.weekNumber, next.seasonType)}`}
        >
          {shortWeekLabel(next)} →
        </Link>
      ) : (
        <span />
      )}
    </div>
  );
}

function shortWeekLabel(week: WeekRef) {
  const label = weekLabel(week.weekNumber, week.seasonType);
  return label.replace("Preseason ", "Pre ").replace("Playoffs ", "Playoffs ");
}
