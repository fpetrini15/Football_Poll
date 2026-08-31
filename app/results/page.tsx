import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import {
  adjacentStoredWeeks,
  getWeekAndRefresh,
  listSeasonYears,
  listStoredWeeks,
  parseWeekQuery,
} from "@/lib/weeks";
import { weekLabel } from "@/lib/nfl";
import { prisma } from "@/lib/prisma";
import { Nav } from "@/components/Nav";
import { SeasonPicker } from "@/components/SeasonPicker";
import { WeekPager } from "@/components/WeekPager";
import { WeekResults } from "@/components/WeekResults";

export default async function ResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; week?: string; type?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const query = await searchParams;
  const parsed = parseWeekQuery(query);
  const week = await getWeekAndRefresh(query);
  const seasonYear = week?.seasonYear ?? parsed.year;
  const [years, storedWeeks] = await Promise.all([
    listSeasonYears(seasonYear),
    seasonYear ? listStoredWeeks(seasonYear) : Promise.resolve([]),
  ]);
  const neighbors = week
    ? adjacentStoredWeeks(storedWeeks, {
        seasonYear: week.seasonYear,
        weekNumber: week.weekNumber,
        seasonType: week.seasonType,
      })
    : null;
  const entries = week
    ? await prisma.entry.findMany({
        where: { weekId: week.id },
        include: { user: true, picks: true },
        orderBy: { createdAt: "asc" },
      })
    : [];

  return (
    <div className="flex min-h-full flex-col">
      <Nav name={user.name ?? "Family"} role={user.role} seasonYear={seasonYear} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-3 py-5 sm:px-4 sm:py-8">
        {seasonYear ? (
          <SeasonPicker
            years={years}
            year={seasonYear}
            hrefFor={(year) => `/results?year=${year}`}
          />
        ) : null}
        {week ? (
          <>
            <WeekPager
              path="/results"
              year={week.seasonYear}
              week={week.weekNumber}
              seasonType={week.seasonType}
              weekTitle={weekLabel(week.weekNumber, week.seasonType)}
              neighbors={neighbors ?? undefined}
            />
            <WeekResults games={week.games} entries={entries} currentUserId={user.id} />
          </>
        ) : (
          <p className="text-white/85">
            {parsed.year
              ? `No weeks stored for ${parsed.year} yet.`
              : "No week loaded yet."}
          </p>
        )}
      </main>
    </div>
  );
}
