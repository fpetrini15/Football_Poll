import type { Entry, Game, Pick, User } from "@prisma/client";
import { asDate } from "./nfl";

export function sheetIsComplete(
  gameCount: number,
  picks: { gameId: string }[],
  tiebreaker: number | null | undefined,
) {
  if (gameCount <= 0) return false;
  if (tiebreaker === null || tiebreaker === undefined) return false;
  const games = new Set(picks.map((pick) => pick.gameId));
  return games.size === gameCount && picks.length === gameCount;
}

export function lastKickoffGame(games: Game[]): Game | null {
  if (games.length === 0) return null;
  return [...games].sort(
    (a, b) => asDate(a.kickoff).getTime() - asDate(b.kickoff).getTime() || a.id.localeCompare(b.id),
  ).at(-1) ?? null;
}

export function combinedFinalScore(game: Game): number | null {
  if (game.status !== "post" || game.homeScore === null || game.awayScore === null) {
    return null;
  }
  return game.homeScore + game.awayScore;
}

function tiebreakDistance(guess: number | null | undefined, combined: number | null): number | null {
  if (combined === null) return null;
  if (guess === null || guess === undefined) return Number.POSITIVE_INFINITY;
  return Math.abs(guess - combined);
}

export type ScoredPick = Pick & {
  points: number | null;
  correct: boolean | null;
  final: boolean;
};

export function scorePick(
  pick: Pick,
  game: Game,
): { points: number | null; correct: boolean | null; final: boolean } {
  const final = game.status === "post";
  if (!final) {
    return { points: null, correct: null, final: false };
  }
  if (!game.winnerAbbrev) {
    return { points: 0, correct: false, final: true };
  }
  const correct = pick.teamAbbrev === game.winnerAbbrev;
  return { points: correct ? pick.confidence : 0, correct, final: true };
}

export function entryRunningTotal(picks: Pick[], gamesById: Map<string, Game>) {
  let total = 0;
  let finalCount = 0;
  for (const pick of picks) {
    const game = gamesById.get(pick.gameId);
    if (!game) continue;
    const scored = scorePick(pick, game);
    if (scored.final && scored.points !== null) {
      total += scored.points;
      finalCount += 1;
    }
  }
  return { total, finalCount };
}

export type WeekStandingRow = {
  userId: string;
  name: string;
  total: number;
  remaining: number;
  possible: number;
  submitted: boolean;
  pickCount: number;
  tiebreaker: number | null;
  tiebreakDiff: number | null;
};

export function rankWeekEntries(
  entries: (Entry & { user: User; picks: Pick[] })[],
  games: Game[],
): WeekStandingRow[] {
  const gamesById = new Map(games.map((g) => [g.id, g]));
  const last = lastKickoffGame(games);
  const combined = last ? combinedFinalScore(last) : null;
  const rows = entries.map((entry) => {
    const { total } = entryRunningTotal(entry.picks, gamesById);
    const remaining = entry.picks.reduce((sum, pick) => {
      const game = gamesById.get(pick.gameId);
      if (!game || game.status === "post") return sum;
      return sum + pick.confidence;
    }, 0);
    const tiebreaker = entry.tiebreaker ?? null;
    return {
      userId: entry.userId,
      name: entry.user.name,
      total,
      remaining,
      possible: total + remaining,
      submitted: sheetIsComplete(games.length, entry.picks, entry.tiebreaker),
      pickCount: entry.picks.length,
      tiebreaker,
      tiebreakDiff: tiebreakDistance(tiebreaker, combined),
    };
  });
  rows.sort(
    (a, b) =>
      b.total - a.total ||
      (a.tiebreakDiff ?? Number.POSITIVE_INFINITY) - (b.tiebreakDiff ?? Number.POSITIVE_INFINITY) ||
      b.possible - a.possible ||
      a.name.localeCompare(b.name),
  );
  return rows;
}

export function isWeekWinner(row: WeekStandingRow, ranked: WeekStandingRow[], complete: boolean) {
  const first = ranked[0];
  if (!complete || !first || ranked.length === 0) return false;
  return (
    row.total === first.total &&
    (row.tiebreakDiff ?? Number.POSITIVE_INFINITY) === (first.tiebreakDiff ?? Number.POSITIVE_INFINITY)
  );
}

export function weekIsComplete(games: Game[]) {
  return games.length > 0 && games.every((g) => g.status === "post");
}

export type SeasonRow = {
  userId: string;
  name: string;
  totalPoints: number;
  weeklyWins: number;
  weeksPlayed: number;
};

export function seasonStandings(
  users: User[],
  weeks: {
    games: Game[];
    entries: (Entry & { user: User; picks: Pick[] })[];
  }[],
): SeasonRow[] {
  const byUser = new Map<string, SeasonRow>(
    users.map((u) => [
      u.id,
      { userId: u.id, name: u.name, totalPoints: 0, weeklyWins: 0, weeksPlayed: 0 },
    ]),
  );

  for (const week of weeks) {
    const ranked = rankWeekEntries(week.entries, week.games);
    const complete = weekIsComplete(week.games);
    for (const row of ranked) {
      const rec = byUser.get(row.userId);
      if (!rec) continue;
      rec.totalPoints += row.total;
      if (row.pickCount > 0) rec.weeksPlayed += 1;
      if (isWeekWinner(row, ranked, complete)) {
        rec.weeklyWins += 1;
      }
    }
  }

  return [...byUser.values()].sort(
    (a, b) =>
      b.totalPoints - a.totalPoints ||
      b.weeklyWins - a.weeklyWins ||
      a.name.localeCompare(b.name),
  );
}

export type SeasonWeekMark = {
  weekNumber: number;
};

export type SeasonPlayerPath = {
  userId: string;
  name: string;
  totals: number[];
};

export type SeasonPointPath = {
  weeks: SeasonWeekMark[];
  players: SeasonPlayerPath[];
};

export function seasonPointPath(
  users: User[],
  weeks: {
    weekNumber: number;
    games: Game[];
    entries: (Entry & { user: User; picks: Pick[] })[];
  }[],
): SeasonPointPath {
  const ordered = [...weeks].sort((a, b) => a.weekNumber - b.weekNumber);
  const weeklyScores = ordered.map((week) => {
    const gamesById = new Map(week.games.map((game) => [game.id, game]));
    const byUser = new Map<string, number>();
    for (const entry of week.entries) {
      byUser.set(entry.userId, entryRunningTotal(entry.picks, gamesById).total);
    }
    return byUser;
  });

  const players = users
    .map((user) => {
      let running = 0;
      let played = false;
      const totals = weeklyScores.map((byUser) => {
        if (byUser.has(user.id)) played = true;
        running += byUser.get(user.id) ?? 0;
        return running;
      });
      return { userId: user.id, name: user.name, totals, played };
    })
    .filter((player) => player.played)
    .sort((a, b) => {
      const aTotal = a.totals.at(-1) ?? 0;
      const bTotal = b.totals.at(-1) ?? 0;
      return bTotal - aTotal || a.name.localeCompare(b.name);
    })
    .map(({ userId, name, totals }) => ({ userId, name, totals }));

  return {
    weeks: ordered.map((week) => ({ weekNumber: week.weekNumber })),
    players,
  };
}
