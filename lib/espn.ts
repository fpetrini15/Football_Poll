import { prisma } from "./prisma";
import { LIVE_SYNC_MIN_MS, weekNeedsLiveRefresh, type GameStatus } from "./nfl";

const IDLE_SYNC_MS = 3 * 60 * 1000;

const SCOREBOARD_PATH = "/apis/site/v2/sports/football/nfl/scoreboard";

// site.api is blocked (403) from cloud egress. site.web.api serves the same JSON.
const SCOREBOARD_HOSTS = [
  "https://site.web.api.espn.com",
  "https://site.api.espn.com",
];

export type ParsedGame = {
  espnEventId: string;
  kickoff: Date;
  status: GameStatus;
  homeName: string;
  homeAbbrev: string;
  awayName: string;
  awayAbbrev: string;
  homeLogo: string | null;
  awayLogo: string | null;
  homeRecord: string | null;
  awayRecord: string | null;
  homeScore: number | null;
  awayScore: number | null;
  winnerAbbrev: string | null;
  neutralSite: boolean;
  venueName: string | null;
  venueCity: string | null;
  venueCountry: string | null;
};

export type ParsedScoreboard = {
  seasonYear: number;
  weekNumber: number;
  seasonType: number;
  games: ParsedGame[];
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function mapStatus(state: string): GameStatus {
  if (state === "in") return "in";
  if (state === "post") return "post";
  return "pre";
}

function parseCompetitor(raw: unknown) {
  const rec = asRecord(raw);
  if (!rec) return null;
  const team = asRecord(rec.team) ?? {};
  const abbrev = str(team.abbreviation).toUpperCase();
  if (!abbrev) return null;
  return {
    homeAway: str(rec.homeAway),
    name: str(team.displayName, abbrev),
    abbrev,
    logo: str(team.logo) || null,
    record: parseOverallRecord(rec.records),
    score: num(rec.score),
    winner: rec.winner === true,
  };
}

function parseOverallRecord(raw: unknown): string | null {
  for (const item of asArray(raw)) {
    const rec = asRecord(item);
    if (!rec) continue;
    if (str(rec.type) === "total" || str(rec.name).toLowerCase() === "overall") {
      const summary = str(rec.summary);
      return summary || null;
    }
  }
  return null;
}


export function parseScoreboard(payload: unknown): ParsedScoreboard {
  const root = asRecord(payload) ?? {};
  const leagues = asArray(root.leagues).map(asRecord);
  const league = leagues[0] ?? {};
  const season = asRecord(league.season) ?? {};
  const week = asRecord(root.week) ?? asRecord(league.week) ?? {};

  const seasonYear = num(season.year) ?? new Date().getFullYear();
  const seasonType = num(season.type) ?? 2;
  const weekNumber = num(week.number) ?? 1;

  const games: ParsedGame[] = [];

  for (const eventRaw of asArray(root.events)) {
    const event = asRecord(eventRaw);
    if (!event) continue;
    const espnEventId = str(event.id);
    const kickoff = new Date(str(event.date));
    if (!espnEventId || Number.isNaN(kickoff.getTime())) continue;

    const statusRec = asRecord(event.status);
    const statusType = asRecord(statusRec?.type);
    const status = mapStatus(str(statusType?.state));
    const completed = statusType?.completed === true || status === "post";

    const competitions = asArray(event.competitions);
    const competition = asRecord(competitions[0]) ?? {};
    const competitors = asArray(competition.competitors).map(parseCompetitor);
    const home = competitors.find((c) => c?.homeAway === "home");
    const away = competitors.find((c) => c?.homeAway === "away");
    if (!home || !away) continue;

    let winnerAbbrev: string | null = null;
    if (completed && home.score !== null && away.score !== null) {
      if (home.score > away.score) winnerAbbrev = home.abbrev;
      else if (away.score > home.score) winnerAbbrev = away.abbrev;
      else winnerAbbrev = null;
    } else if (completed) {
      if (home.winner && !away.winner) winnerAbbrev = home.abbrev;
      else if (away.winner && !home.winner) winnerAbbrev = away.abbrev;
    }

    const venue = asRecord(competition.venue) ?? {};
    const address = asRecord(venue.address) ?? {};
    const venueCountry = str(address.country) || null;
    const venueCity = str(address.city) || null;

    games.push({
      espnEventId,
      kickoff,
      status: completed ? "post" : status,
      homeName: home.name,
      homeAbbrev: home.abbrev,
      awayName: away.name,
      awayAbbrev: away.abbrev,
      homeLogo: home.logo,
      awayLogo: away.logo,
      homeRecord: home.record,
      awayRecord: away.record,
      homeScore: home.score,
      awayScore: away.score,
      winnerAbbrev,
      neutralSite: competition.neutralSite === true,
      venueName: str(venue.fullName) || null,
      venueCity,
      venueCountry,
    });
  }

  games.sort((a, b) => a.kickoff.getTime() - b.kickoff.getTime());

  return { seasonYear, weekNumber, seasonType, games };
}

export async function fetchScoreboard(params?: {
  year?: number;
  week?: number;
  seasonType?: number;
}): Promise<ParsedScoreboard> {
  const query = new URLSearchParams();
  if (params?.year) query.set("dates", String(params.year));
  if (params?.week) query.set("week", String(params.week));
  if (params?.seasonType) query.set("seasontype", String(params.seasonType));
  const qs = query.toString();

  let lastStatus = 0;
  for (const host of SCOREBOARD_HOSTS) {
    const url = `${host}${SCOREBOARD_PATH}${qs ? `?${qs}` : ""}`;
    const response = await fetch(url, {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(15000),
    });
    if (response.ok) {
      return parseScoreboard(await response.json());
    }
    lastStatus = response.status;
  }

  throw new Error(`ESPN scoreboard failed (${lastStatus})`);
}

export async function syncWeekFromEspn(params?: {
  year?: number;
  week?: number;
  seasonType?: number;
  force?: boolean;
}) {
  const now = new Date();
  if (params?.year && params?.week && !params.force) {
    const seasonType = params.seasonType ?? 2;
    const existing = await prisma.week.findUnique({
      where: {
        seasonYear_weekNumber_seasonType: {
          seasonYear: params.year,
          weekNumber: params.week,
          seasonType,
        },
      },
      include: { games: { select: { status: true, kickoff: true } } },
    });
    const interval = weekNeedsLiveRefresh(existing?.games ?? [])
      ? LIVE_SYNC_MIN_MS
      : IDLE_SYNC_MS;
    if (
      existing?.lastSyncedAt &&
      now.getTime() - existing.lastSyncedAt.getTime() < interval
    ) {
      return existing;
    }
  }

  const board = await fetchScoreboard(params);

  const week = await prisma.week.upsert({
    where: {
      seasonYear_weekNumber_seasonType: {
        seasonYear: board.seasonYear,
        weekNumber: board.weekNumber,
        seasonType: board.seasonType,
      },
    },
    create: {
      seasonYear: board.seasonYear,
      weekNumber: board.weekNumber,
      seasonType: board.seasonType,
      lastSyncedAt: now,
    },
    update: { lastSyncedAt: now },
  });

  for (const game of board.games) {
    await prisma.game.upsert({
      where: { espnEventId: game.espnEventId },
      create: {
        weekId: week.id,
        espnEventId: game.espnEventId,
        kickoff: game.kickoff,
        status: game.status,
        homeName: game.homeName,
        homeAbbrev: game.homeAbbrev,
        awayName: game.awayName,
        awayAbbrev: game.awayAbbrev,
        homeLogo: game.homeLogo,
        awayLogo: game.awayLogo,
        homeRecord: game.homeRecord,
        awayRecord: game.awayRecord,
        homeScore: game.homeScore,
        awayScore: game.awayScore,
        winnerAbbrev: game.winnerAbbrev,
        neutralSite: game.neutralSite,
        venueName: game.venueName,
        venueCity: game.venueCity,
        venueCountry: game.venueCountry,
      },
      update: {
        weekId: week.id,
        kickoff: game.kickoff,
        status: game.status,
        homeName: game.homeName,
        homeAbbrev: game.homeAbbrev,
        awayName: game.awayName,
        awayAbbrev: game.awayAbbrev,
        homeLogo: game.homeLogo,
        awayLogo: game.awayLogo,
        homeRecord: game.homeRecord,
        awayRecord: game.awayRecord,
        homeScore: game.homeScore,
        awayScore: game.awayScore,
        winnerAbbrev: game.winnerAbbrev,
        neutralSite: game.neutralSite,
        venueName: game.venueName,
        venueCity: game.venueCity,
        venueCountry: game.venueCountry,
      },
    });
  }

  return week;
}

let currentCache: { at: number; data: ParsedScoreboard } | null = null;

export async function currentEspnWeek() {
  if (currentCache && Date.now() - currentCache.at < 5 * 60 * 1000) {
    return currentCache.data;
  }
  const data = await fetchScoreboard();
  currentCache = { at: Date.now(), data };
  return data;
}

export async function maybeRefreshWeek(weekId: string, force = false) {
  const week = await prisma.week.findUnique({ where: { id: weekId } });
  if (!week) return null;
  return syncWeekFromEspn({
    year: week.seasonYear,
    week: week.weekNumber,
    seasonType: week.seasonType,
    force,
  });
}
