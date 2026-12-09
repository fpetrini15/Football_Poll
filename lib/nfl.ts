export const NFL_TZ = "America/New_York";

export type GameStatus = "pre" | "in" | "post";

export function asDate(value: Date | string) {
  return value instanceof Date ? value : new Date(value);
}

export function isGameLocked(kickoff: Date | string, status: string, now = new Date()) {
  return status !== "pre" || asDate(kickoff).getTime() <= now.getTime();
}

export const LIVE_SYNC_MIN_MS = 2 * 60 * 1000;
const KICKOFF_SOON_MS = 15 * 60 * 1000;

export function weekNeedsLiveRefresh(
  games: { status: string; kickoff: Date | string }[],
  now = new Date(),
) {
  if (games.length === 0) return false;
  if (games.every((game) => game.status === "post")) return false;
  const soon = now.getTime() + KICKOFF_SOON_MS;
  return games.some((game) => {
    if (game.status === "in") return true;
    if (game.status === "post") return false;
    return asDate(game.kickoff).getTime() <= soon;
  });
}

export function formatKickoff(date: Date | string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: NFL_TZ,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(asDate(date));
}

export function seasonTypeLabel(seasonType: number) {
  if (seasonType === 1) return "Preseason";
  if (seasonType === 3) return "Playoffs";
  return "Regular season";
}

export function weekLabel(weekNumber: number, seasonType: number) {
  const phase = seasonType === 1 ? "Preseason " : seasonType === 3 ? "Playoffs " : "";
  return `${phase}Week ${weekNumber}`;
}

type Conference = "AFC" | "NFC";
type DivisionName =
  | "AFC East"
  | "AFC North"
  | "AFC South"
  | "AFC West"
  | "NFC East"
  | "NFC North"
  | "NFC South"
  | "NFC West";

type TeamAffiliation = {
  conference: Conference;
  division: DivisionName;
};

const DIVISIONS: Record<DivisionName, string[]> = {
  "AFC East": ["BUF", "MIA", "NE", "NYJ"],
  "AFC North": ["BAL", "CIN", "CLE", "PIT"],
  "AFC South": ["HOU", "IND", "JAX", "JAC", "TEN"],
  "AFC West": ["DEN", "KC", "LV", "LAC"],
  "NFC East": ["DAL", "NYG", "PHI", "WAS", "WSH"],
  "NFC North": ["CHI", "DET", "GB", "MIN"],
  "NFC South": ["ATL", "CAR", "NO", "TB"],
  "NFC West": ["ARI", "LA", "LAR", "SF", "SEA"],
};

const AFFILIATIONS: Record<string, TeamAffiliation> = Object.fromEntries(
  (Object.entries(DIVISIONS) as [DivisionName, string[]][]).flatMap(([division, abbrevs]) =>
    abbrevs.map((abbrev) => [
      abbrev,
      { conference: division.startsWith("AFC") ? "AFC" : "NFC", division },
    ]),
  ),
);

export function teamAffiliation(abbrev: string): TeamAffiliation | null {
  return AFFILIATIONS[abbrev.trim().toUpperCase()] ?? null;
}

export type MatchupKind =
  | { type: "division"; conference: Conference; division: DivisionName }
  | { type: "conference"; conference: Conference }
  | { type: "interconference" };

export function classifyMatchup(homeAbbrev: string, awayAbbrev: string): MatchupKind | null {
  const home = teamAffiliation(homeAbbrev);
  const away = teamAffiliation(awayAbbrev);
  if (!home || !away) return null;
  if (home.division === away.division) {
    return { type: "division", conference: home.conference, division: home.division };
  }
  if (home.conference === away.conference) {
    return { type: "conference", conference: home.conference };
  }
  return { type: "interconference" };
}

const CANONICAL_ABBREV: Record<string, string> = {
  JAC: "JAX",
  WSH: "WAS",
  LAR: "LA",
};

function canonicalAbbrev(abbrev: string) {
  const upper = abbrev.trim().toUpperCase();
  return CANONICAL_ABBREV[upper] ?? upper;
}

function pairKey(a: string, b: string) {
  return [canonicalAbbrev(a), canonicalAbbrev(b)].sort().join("-");
}

const RIVALRIES: { key: string; name: string }[] = [
  ["SF", "SEA", "49ers–Seahawks"],
  ["SF", "LA", "49ers–Rams"],
  ["CHI", "GB", "Bears–Packers"],
  ["GB", "MIN", "Packers–Vikings"],
  ["DAL", "PHI", "Cowboys–Eagles"],
  ["DAL", "NYG", "Cowboys–Giants"],
  ["DAL", "WAS", "Cowboys–Commanders"],
  ["PHI", "NYG", "Eagles–Giants"],
  ["BAL", "PIT", "Ravens–Steelers"],
  ["PIT", "CLE", "Steelers–Browns"],
  ["NO", "ATL", "Saints–Falcons"],
  ["KC", "LV", "Chiefs–Raiders"],
  ["DEN", "LV", "Broncos–Raiders"],
  ["NE", "NYJ", "Patriots–Jets"],
].map(([a, b, name]) => ({ key: pairKey(a, b), name }));

const RIVALRY_BY_KEY = new Map(RIVALRIES.map((r) => [r.key, r.name]));

export function rivalryName(homeAbbrev: string, awayAbbrev: string): string | null {
  return RIVALRY_BY_KEY.get(pairKey(homeAbbrev, awayAbbrev)) ?? null;
}

export function venueLabel(city?: string | null, country?: string | null) {
  const place = city?.trim() || country?.trim();
  return place || null;
}

export function venueTitle(name?: string | null, city?: string | null, country?: string | null) {
  return [name, city, country].filter(Boolean).join(" · ") || "Neutral site";
}
