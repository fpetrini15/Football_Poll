"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import type { Game, Pick } from "@prisma/client";
import { savePicks, type PickInput } from "@/app/actions/picks";
import { formatKickoff, isGameLocked } from "@/lib/nfl";
import { lastKickoffGame } from "@/lib/scoring";
import { MatchupBadge, MatchupLegend } from "@/components/MatchupBadge";
import { TeamLogo } from "@/components/TeamLogo";
import { useUnsavedChanges } from "@/components/UnsavedChanges";

type Draft = Record<string, { teamAbbrev: string; confidence: number | "" }>;

function buildDraft(games: Game[], picks: Pick[]): Draft {
  const draft: Draft = {};
  for (const game of games) {
    const pick = picks.find((p) => p.gameId === game.id);
    draft[game.id] = {
      teamAbbrev: pick?.teamAbbrev ?? "",
      confidence: pick?.confidence ?? "",
    };
  }
  return draft;
}

function draftsEqual(left: Draft, right: Draft) {
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  for (const key of keys) {
    if (left[key]?.teamAbbrev !== right[key]?.teamAbbrev) return false;
    if (left[key]?.confidence !== right[key]?.confidence) return false;
  }
  return true;
}

export function PickSheet({
  weekId,
  games,
  initialPicks,
  initialTiebreaker,
}: {
  weekId: string;
  games: Game[];
  initialPicks: Pick[];
  initialTiebreaker: number | null;
}) {
  const lastGame = lastKickoffGame(games);
  const [draft, setDraft] = useState<Draft>(() => buildDraft(games, initialPicks));
  const [saved, setSaved] = useState<Draft>(() => buildDraft(games, initialPicks));
  const [tiebreaker, setTiebreaker] = useState<number | "">(
    initialTiebreaker === null ? "" : initialTiebreaker,
  );
  const [savedTiebreaker, setSavedTiebreaker] = useState<number | "">(
    initialTiebreaker === null ? "" : initialTiebreaker,
  );
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const { setDirty } = useUnsavedChanges();
  const dirty = !draftsEqual(draft, saved) || tiebreaker !== savedTiebreaker;

  useEffect(() => {
    setDirty(dirty);
    return () => setDirty(false);
  }, [dirty, setDirty]);
  const now = new Date();
  const max = games.length;

  const used = useMemo(() => {
    const set = new Set<number>();
    for (const row of Object.values(draft)) {
      if (typeof row.confidence === "number") set.add(row.confidence);
    }
    return set;
  }, [draft]);

  const lockedConfidence = useMemo(() => {
    const set = new Set<number>();
    for (const game of games) {
      if (!isGameLocked(game.kickoff, game.status, now)) continue;
      const value = draft[game.id]?.confidence;
      if (typeof value === "number") set.add(value);
    }
    return set;
  }, [games, draft, now]);

  const lastLocked = lastGame
    ? isGameLocked(lastGame.kickoff, lastGame.status, now)
    : false;
  const tbReady =
    typeof tiebreaker === "number" &&
    Number.isInteger(tiebreaker) &&
    tiebreaker >= 0 &&
    tiebreaker <= 199;
  const complete =
    games.every((game) => {
      const row = draft[game.id];
      return row?.teamAbbrev && typeof row.confidence === "number";
    }) && tbReady;

  function setTeam(gameId: string, teamAbbrev: string, locked: boolean) {
    if (locked) return;
    setDraft((prev) => ({
      ...prev,
      [gameId]: { ...prev[gameId], teamAbbrev },
    }));
    setMessage("");
    setError("");
  }

  function setConfidence(gameId: string, value: string, locked: boolean) {
    if (locked) return;
    const next = value === "" ? "" : Number(value);
    setDraft((prev) => {
      const copy = { ...prev };
      if (typeof next === "number") {
        for (const [id, row] of Object.entries(copy)) {
          if (id !== gameId && row.confidence === next) {
            const other = games.find((game) => game.id === id);
            if (other && isGameLocked(other.kickoff, other.status, now)) {
              return prev;
            }
            copy[id] = { ...row, confidence: prev[gameId].confidence };
          }
        }
      }
      copy[gameId] = { ...copy[gameId], confidence: next };
      return copy;
    });
    setMessage("");
    setError("");
  }

  function persist() {
    const picks: PickInput[] = Object.entries(draft)
      .filter(([, row]) => row.teamAbbrev && typeof row.confidence === "number")
      .map(([gameId, row]) => ({
        gameId,
        teamAbbrev: row.teamAbbrev,
        confidence: row.confidence as number,
      }));

    startTransition(async () => {
      const result = await savePicks(
        weekId,
        picks,
        typeof tiebreaker === "number" ? tiebreaker : null,
      );
      if ("error" in result) {
        setError(result.error ?? "Could not save picks.");
        setMessage("");
      } else {
        setError("");
        setSaved(draft);
        setSavedTiebreaker(tiebreaker);
        setMessage(complete ? "Picks saved. Your sheet is in." : "Picks saved.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-base text-white/85">
        Pick a winner, then rank confidence from {max} (your lock) down to 1 (toss-up). Each
        number can be used once. Games lock at kickoff. On the last game, guess the combined
        final score (both teams) as a tiebreaker. Save whenever you want — a game counts once
        its pick is saved and that game locks.
      </p>
      <MatchupLegend />

      <ul className="flex flex-col gap-3">
        {games.map((game) => {
          const locked = isGameLocked(game.kickoff, game.status, now);
          const row = draft[game.id];
          const picked = row?.teamAbbrev;
          const isLast = lastGame?.id === game.id;
          const final = game.status === "post";
          const winner = game.winnerAbbrev;
          const pickCorrect = Boolean(final && winner && picked && picked === winner);
          const pickWrong = Boolean(final && winner && picked && picked !== winner);
          const awayResult =
            picked === game.awayAbbrev ? (pickCorrect ? "win" : pickWrong ? "loss" : null) : null;
          const homeResult =
            picked === game.homeAbbrev ? (pickCorrect ? "win" : pickWrong ? "loss" : null) : null;
          return (
            <li
              key={game.id}
              className={
                pickCorrect
                  ? "ticket-card rounded-xl border-2 border-win bg-[color-mix(in_srgb,var(--win)_12%,var(--card))] p-3 sm:p-5"
                  : pickWrong
                    ? "ticket-card rounded-xl border-2 border-loss bg-[color-mix(in_srgb,var(--loss)_12%,var(--card))] p-3 sm:p-5"
                    : locked
                      ? "ticket-card rounded-xl border border-line border-l-4 border-l-muted bg-paper-dark/80 p-3 grayscale-[.45] sm:p-5"
                      : "ticket-card rounded-xl border border-line border-l-4 border-l-forest bg-card p-3 sm:p-5"
              }
            >
              <div className="mb-3 flex items-start justify-between gap-2 text-sm text-muted">
                <span className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="shrink-0">{formatKickoff(game.kickoff)}</span>
                  <MatchupBadge
                    homeAbbrev={game.homeAbbrev}
                    awayAbbrev={game.awayAbbrev}
                    neutralSite={game.neutralSite}
                    venueName={game.venueName}
                    venueCity={game.venueCity}
                    venueCountry={game.venueCountry}
                  />
                </span>
                <span
                  className={
                    final && pickCorrect
                      ? "shrink-0 rounded-md bg-win/15 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-win"
                      : final && pickWrong
                        ? "shrink-0 rounded-md bg-loss/15 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-loss"
                        : locked
                          ? "shrink-0 rounded-md bg-forest/15 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-forest"
                          : "shrink-0 text-sm text-win"
                  }
                >
                  {final
                    ? pickCorrect
                      ? "Win"
                      : pickWrong
                        ? "Miss"
                        : "Final"
                    : locked
                      ? game.status === "in"
                        ? "Live · locked"
                        : "Locked"
                      : "Open"}
                </span>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="grid min-w-0 flex-1 grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:gap-2">
                  <TeamButton
                    name={game.awayName}
                    abbrev={game.awayAbbrev}
                    logo={game.awayLogo}
                    record={game.awayRecord}
                    score={final || game.status === "in" ? game.awayScore : null}
                    selected={picked === game.awayAbbrev}
                    locked={locked}
                    result={awayResult}
                    onClick={() => setTeam(game.id, game.awayAbbrev, locked)}
                  />
                  <span className="text-sm font-medium text-muted">
                    {game.neutralSite ? "vs" : "@"}
                  </span>
                  <TeamButton
                    name={game.homeName}
                    abbrev={game.homeAbbrev}
                    logo={game.homeLogo}
                    record={game.homeRecord}
                    score={final || game.status === "in" ? game.homeScore : null}
                    selected={picked === game.homeAbbrev}
                    locked={locked}
                    result={homeResult}
                    onClick={() => setTeam(game.id, game.homeAbbrev, locked)}
                  />
                </div>
                <label className="flex min-w-0 items-center gap-2 text-base sm:w-44">
                  <span className="text-muted">Pts</span>
                  <select
                    disabled={locked}
                    value={row?.confidence === "" ? "" : String(row?.confidence)}
                    onChange={(e) => setConfidence(game.id, e.target.value, locked)}
                    className={
                      pickCorrect
                        ? "w-full rounded-md border-2 border-win bg-white px-3 py-2.5 text-base text-win disabled:cursor-not-allowed"
                        : pickWrong
                          ? "w-full rounded-md border-2 border-loss bg-white px-3 py-2.5 text-base text-loss disabled:cursor-not-allowed"
                          : "w-full rounded-md border border-line bg-white px-3 py-2.5 text-base disabled:cursor-not-allowed disabled:bg-paper-dark disabled:text-muted disabled:opacity-80"
                    }
                  >
                    <option value="">—</option>
                    {Array.from({ length: max }, (_, i) => max - i).map((n) => (
                      <option
                        key={n}
                        value={n}
                        disabled={lockedConfidence.has(n) && row?.confidence !== n}
                      >
                        {n}
                        {lockedConfidence.has(n) && row?.confidence !== n
                          ? " (locked)"
                          : used.has(n) && row?.confidence !== n
                            ? " (used)"
                            : ""}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {isLast ? (
                <label className="mt-3 flex flex-col gap-1.5 text-base">
                  <span className="text-muted">
                    Tiebreaker — combined final score ({game.awayAbbrev} + {game.homeAbbrev})
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={199}
                    step={1}
                    disabled={lastLocked}
                    value={tiebreaker}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setTiebreaker(raw === "" ? "" : Number(raw));
                      setMessage("");
                      setError("");
                    }}
                    placeholder="e.g. 47"
                    className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-base disabled:opacity-60 sm:max-w-40"
                  />
                </label>
              ) : null}
            </li>
          );
        })}
      </ul>

      {dirty ? <p className="text-base text-gold">Unsaved changes — save before you leave.</p> : null}
      {error ? <p className="text-base text-loss">{error}</p> : null}
      {message ? <p className="text-base text-gold-2">{message}</p> : null}

      <button
        type="button"
        disabled={pending}
        onClick={() => persist()}
        className="w-full rounded-md bg-paper px-5 py-3 text-lg font-medium text-forest hover:bg-paper-dark disabled:opacity-60 sm:w-auto"
      >
        {pending ? "Saving…" : "Save picks"}
      </button>
    </div>
  );
}

function TeamButton({
  name,
  abbrev,
  logo,
  record,
  score,
  selected,
  locked,
  result,
  onClick,
}: {
  name: string;
  abbrev: string;
  logo: string | null;
  record: string | null;
  score: number | null;
  selected: boolean;
  locked: boolean;
  result: "win" | "loss" | null;
  onClick: () => void;
}) {
  const tone =
    result === "win"
      ? "cursor-not-allowed border-win bg-white/80 ring-2 ring-win"
      : result === "loss"
        ? "cursor-not-allowed border-loss bg-white/80 ring-2 ring-loss"
        : locked && selected
          ? "cursor-not-allowed border-forest/35 bg-paper-dark ring-1 ring-forest/20"
          : locked
            ? "cursor-not-allowed border-line/50 bg-white/50 opacity-55"
            : selected
              ? "border-gold bg-gold/15 ring-2 ring-gold"
              : "border-line bg-white hover:border-forest/40";

  return (
    <button
      type="button"
      disabled={locked}
      onClick={onClick}
      className={`flex min-h-12 min-w-0 items-center gap-1.5 rounded-lg border px-2 py-2 text-left transition sm:min-h-16 sm:gap-2.5 sm:px-3 sm:py-2.5 ${tone}`}
    >
      <TeamLogo src={logo} abbrev={abbrev} size="sm" />
      <span className="flex min-w-0 flex-col">
        <span className="flex items-baseline gap-1.5 leading-tight">
          <span className="text-sm font-semibold sm:text-base">{abbrev}</span>
          {score !== null && score !== undefined ? (
            <span className="text-sm font-semibold tabular-nums sm:text-base">{score}</span>
          ) : record ? (
            <span className="text-xs tabular-nums text-muted sm:text-sm">{record}</span>
          ) : null}
        </span>
        <span className="hidden truncate text-sm text-muted sm:block">{name}</span>
      </span>
    </button>
  );
}
