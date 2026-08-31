"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { isGameLocked } from "@/lib/nfl";
import { lastKickoffGame } from "@/lib/scoring";

export type PickInput = {
  gameId: string;
  teamAbbrev: string;
  confidence: number;
};

const TIEBREAKER_MAX = 199;

function parseTiebreaker(value: number | null | undefined) {
  if (value === null || value === undefined) return null;
  if (!Number.isInteger(value) || value < 0 || value > TIEBREAKER_MAX) return undefined;
  return value;
}

export async function savePicks(
  weekId: string,
  picks: PickInput[],
  submit: boolean,
  tiebreaker: number | null = null,
) {
  const user = await requireUser();
  const week = await prisma.week.findUnique({
    where: { id: weekId },
    include: { games: true },
  });
  if (!week) {
    return { error: "That week is not on the board yet." };
  }

  const gamesById = new Map(week.games.map((g) => [g.id, g]));
  const now = new Date();

  for (const pick of picks) {
    const game = gamesById.get(pick.gameId);
    if (!game) {
      return { error: "One of those games is not in this week." };
    }
    const validTeams = [game.homeAbbrev, game.awayAbbrev];
    if (!validTeams.includes(pick.teamAbbrev)) {
      return { error: `Invalid team pick for ${game.awayAbbrev} @ ${game.homeAbbrev}.` };
    }
    if (!Number.isInteger(pick.confidence) || pick.confidence < 1 || pick.confidence > week.games.length) {
      return { error: "Confidence must be a unique number from 1 to the number of games." };
    }
  }

  const existing = await prisma.entry.findUnique({
    where: { userId_weekId: { userId: user.id, weekId } },
    include: { picks: true },
  });
  const lockedPicks = new Map(
    (existing?.picks ?? [])
      .filter((p) => {
        const game = gamesById.get(p.gameId);
        return game ? isGameLocked(game.kickoff, game.status, now) : true;
      })
      .map((p) => [p.gameId, p]),
  );

  const nextPicks: PickInput[] = [];
  const seenGames = new Set<string>();
  const seenConfidence = new Set<number>();

  for (const locked of lockedPicks.values()) {
    nextPicks.push({
      gameId: locked.gameId,
      teamAbbrev: locked.teamAbbrev,
      confidence: locked.confidence,
    });
    seenGames.add(locked.gameId);
    seenConfidence.add(locked.confidence);
  }

  for (const pick of picks) {
    const game = gamesById.get(pick.gameId);
    if (!game) continue;
    if (isGameLocked(game.kickoff, game.status, now)) continue;
    if (seenGames.has(pick.gameId)) {
      return { error: "Duplicate game pick." };
    }
    if (seenConfidence.has(pick.confidence)) {
      return { error: `Confidence ${pick.confidence} is already used.` };
    }
    nextPicks.push(pick);
    seenGames.add(pick.gameId);
    seenConfidence.add(pick.confidence);
  }

  if (submit && nextPicks.length !== week.games.length) {
    return { error: "Pick a winner and a unique confidence for every game before submitting." };
  }

  const lastGame = lastKickoffGame(week.games);
  const lastLocked = lastGame
    ? isGameLocked(lastGame.kickoff, lastGame.status, now)
    : true;
  let nextTiebreaker = existing?.tiebreaker ?? null;
  if (!lastLocked) {
    const parsed = parseTiebreaker(tiebreaker);
    if (tiebreaker !== null && parsed === undefined) {
      return { error: "Tiebreaker must be a whole number from 0 to 199." };
    }
    nextTiebreaker = parsed ?? null;
  }
  if (submit && nextTiebreaker === null) {
    return { error: "Enter a tiebreaker for the last game’s combined score (0–199)." };
  }

  await prisma.$transaction(async (tx) => {
    const entry = await tx.entry.upsert({
      where: { userId_weekId: { userId: user.id, weekId } },
      create: {
        userId: user.id,
        weekId,
        submittedAt: submit ? new Date() : null,
        tiebreaker: nextTiebreaker,
      },
      update: {
        submittedAt: submit ? new Date() : existing?.submittedAt ?? null,
        tiebreaker: nextTiebreaker,
      },
    });

    await tx.pick.deleteMany({ where: { entryId: entry.id } });
    if (nextPicks.length > 0) {
      await tx.pick.createMany({
        data: nextPicks.map((pick) => ({
          entryId: entry.id,
          gameId: pick.gameId,
          teamAbbrev: pick.teamAbbrev,
          confidence: pick.confidence,
        })),
      });
    }
  });

  revalidatePath("/");
  revalidatePath("/results");
  revalidatePath("/standings");
  return { ok: true as const };
}
