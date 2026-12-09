import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { seasonPointPath, seasonStandings } from "@/lib/scoring";
import { getWeekAndRefresh, listSeasonYears, parseWeekQuery, resolveSeasonYear } from "@/lib/weeks";
import { Nav } from "@/components/Nav";
import { SeasonPicker } from "@/components/SeasonPicker";
import { StandingsChart } from "@/components/StandingsChart";
import { StandingsTable } from "@/components/StandingsTable";

export default async function StandingsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const query = await searchParams;
  const requested = parseWeekQuery(query).year;
  const year = await resolveSeasonYear(requested);
  const years = await listSeasonYears(year);
  await getWeekAndRefresh({});

  const [users, weeks] = await Promise.all([
    prisma.user.findMany({ orderBy: { name: "asc" } }),
    prisma.week.findMany({
      where: { seasonYear: year, seasonType: 2 },
      include: {
        games: true,
        entries: { include: { user: true, picks: true } },
      },
      orderBy: { weekNumber: "asc" },
    }),
  ]);

  const rows = seasonStandings(users, weeks);
  const pointPath = seasonPointPath(users, weeks);

  return (
    <div className="flex min-h-full flex-col">
      <Nav name={user.name ?? "Family"} role={user.role} seasonYear={year} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-3 py-5 sm:px-4 sm:py-8">
        <SeasonPicker years={years} year={year} hrefFor={(option) => `/standings?year=${option}`} />
        <h1 className="mb-2 font-serif text-2xl leading-tight text-white [text-shadow:0_1px_2px_rgba(28,58,42,0.55)] sm:text-3xl md:text-4xl">
          {year} season standings
        </h1>
        <p className="mb-6 max-w-prose text-pretty text-white/85 [text-shadow:0_1px_2px_rgba(28,58,42,0.45)]">
          Total confidence points across the {year} regular season. Weekly wins go to whoever
          is first when every game that week is final. A points tie goes to whoever is closer
          to the last game’s combined score; equal distance still shares the win.
        </p>
        <StandingsTable rows={rows} />
        <StandingsChart path={pointPath} />
      </main>
    </div>
  );
}
