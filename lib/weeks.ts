import { prisma } from "@/lib/prisma";
import { currentEspnWeek, maybeRefreshWeek, syncWeekFromEspn } from "@/lib/espn";

export type WeekQuery = {
  year?: string;
  week?: string;
  type?: string;
};

export type WeekRef = {
  seasonYear: number;
  weekNumber: number;
  seasonType: number;
};

export function parseWeekQuery(query: WeekQuery) {
  const year = query.year ? Number(query.year) : undefined;
  const week = query.week ? Number(query.week) : undefined;
  const seasonType = query.type ? Number(query.type) : undefined;
  return {
    year: year && Number.isFinite(year) ? year : undefined,
    week: week && Number.isFinite(week) ? week : undefined,
    seasonType: seasonType && Number.isFinite(seasonType) ? seasonType : undefined,
  };
}

export function weekSearch(year: number, week: number, seasonType: number) {
  return `year=${year}&week=${week}&type=${seasonType}`;
}

const weekWithGames = {
  games: { orderBy: { kickoff: "asc" as const } },
};

function weekOrder() {
  return [{ seasonType: "desc" as const }, { weekNumber: "desc" as const }];
}

export async function listSeasonYears(extraYear?: number) {
  const rows = await prisma.week.findMany({
    distinct: ["seasonYear"],
    select: { seasonYear: true },
    orderBy: { seasonYear: "desc" },
  });
  const years = new Set(rows.map((row) => row.seasonYear));
  if (extraYear && Number.isFinite(extraYear)) years.add(extraYear);
  return [...years].sort((a, b) => b - a);
}

export async function listStoredWeeks(year: number): Promise<WeekRef[]> {
  const rows = await prisma.week.findMany({
    where: { seasonYear: year },
    select: { seasonYear: true, weekNumber: true, seasonType: true },
    orderBy: [{ seasonType: "asc" }, { weekNumber: "asc" }],
  });
  return rows;
}

export function adjacentStoredWeeks(weeks: WeekRef[], current: WeekRef) {
  const sameYear = weeks
    .filter((week) => week.seasonYear === current.seasonYear)
    .sort((a, b) => a.seasonType - b.seasonType || a.weekNumber - b.weekNumber);
  const index = sameYear.findIndex(
    (week) => week.weekNumber === current.weekNumber && week.seasonType === current.seasonType,
  );
  return {
    prev: index > 0 ? sameYear[index - 1] : null,
    next: index >= 0 && index < sameYear.length - 1 ? sameYear[index + 1] : null,
  };
}

export async function resolveSeasonYear(requested?: number) {
  const years = await listSeasonYears();
  if (requested && years.includes(requested)) return requested;

  try {
    const current = await currentEspnWeek();
    if (years.includes(current.seasonYear) || years.length === 0) {
      return current.seasonYear;
    }
  } catch {
    // Fall through to the newest stored year.
  }

  return years[0] ?? new Date().getFullYear();
}

export async function getWeekWithGames(query: WeekQuery) {
  const parsed = parseWeekQuery(query);

  if (parsed.year && parsed.week) {
    const seasonType = parsed.seasonType ?? 2;
    return prisma.week.findUnique({
      where: {
        seasonYear_weekNumber_seasonType: {
          seasonYear: parsed.year,
          weekNumber: parsed.week,
          seasonType,
        },
      },
      include: weekWithGames,
    });
  }

  if (parsed.year) {
    return prisma.week.findFirst({
      where: { seasonYear: parsed.year },
      orderBy: weekOrder(),
      include: weekWithGames,
    });
  }

  try {
    const current = await currentEspnWeek();
    const match = await prisma.week.findUnique({
      where: {
        seasonYear_weekNumber_seasonType: {
          seasonYear: current.seasonYear,
          weekNumber: current.weekNumber,
          seasonType: current.seasonType,
        },
      },
      include: weekWithGames,
    });
    if (match) return match;

    const synced = await syncWeekFromEspn({
      year: current.seasonYear,
      week: current.weekNumber,
      seasonType: current.seasonType,
      force: true,
    });
    return prisma.week.findUnique({
      where: { id: synced.id },
      include: weekWithGames,
    });
  } catch {
    // ESPN can be down; fall through to latest stored week.
  }

  return prisma.week.findFirst({
    orderBy: [{ seasonYear: "desc" }, { seasonType: "desc" }, { weekNumber: "desc" }],
    include: weekWithGames,
  });
}

function weekNeedsLiveRefresh(games: { status: string }[]) {
  const allPre = games.length === 0 || games.every((game) => game.status === "pre");
  const allPost = games.length > 0 && games.every((game) => game.status === "post");
  return !allPre && !allPost;
}

export async function getWeekAndRefresh(query: WeekQuery) {
  const week = await getWeekWithGames(query);
  if (!week) return null;
  if (weekNeedsLiveRefresh(week.games)) {
    await maybeRefreshWeek(week.id);
    return prisma.week.findUnique({
      where: { id: week.id },
      include: weekWithGames,
    });
  }
  return week;
}
