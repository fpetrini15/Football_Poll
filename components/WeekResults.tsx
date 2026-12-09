import type { Entry, Game, Pick, User } from "@prisma/client";
import { formatKickoff, isGameLocked } from "@/lib/nfl";
import { MatchupBadge } from "@/components/MatchupBadge";
import { TeamLogo } from "@/components/TeamLogo";
import { combinedFinalScore, isWeekWinner, lastKickoffGame, rankWeekEntries, scorePick, weekIsComplete } from "@/lib/scoring";

type FullEntry = Entry & { user: User; picks: Pick[] };

export function WeekResults({
  games,
  entries,
  currentUserId,
}: {
  games: Game[];
  entries: FullEntry[];
  currentUserId: string;
}) {
  const now = new Date();
  const ranked = rankWeekEntries(entries, games);
  const complete = weekIsComplete(games);
  const lastGame = lastKickoffGame(games);
  const lastLocked = lastGame ? isGameLocked(lastGame.kickoff, lastGame.status, now) : false;
  const combined = lastGame ? combinedFinalScore(lastGame) : null;

  return (
    <div className="flex flex-col gap-8">
      <section className="ticket-card overflow-x-auto rounded-xl border border-line bg-card">
        <table className="w-full text-left text-sm sm:min-w-[28rem] sm:text-base">
        <thead className="bg-paper text-forest">
            <tr>
              <th className="px-2 py-2 font-medium sm:px-4 sm:py-3">#</th>
              <th className="px-2 py-2 font-medium sm:px-4 sm:py-3">Name</th>
              <th className="px-2 py-2 font-medium sm:px-4 sm:py-3">Pts</th>
              <th className="px-2 py-2 font-medium sm:px-4 sm:py-3">Left</th>
              <th className="px-2 py-2 font-medium sm:px-4 sm:py-3">TB</th>
              <th className="px-2 py-2 font-medium sm:px-4 sm:py-3">Sheet</th>
            </tr>
          </thead>
          <tbody>
            {ranked.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-2 py-6 text-center text-muted sm:px-4">
                  No picks yet this week.
                </td>
              </tr>
            ) : (
              ranked.map((row, index) => {
                const leading = isWeekWinner(row, ranked, complete);
                const tbDiff =
                  row.tiebreakDiff !== null && Number.isFinite(row.tiebreakDiff)
                    ? row.tiebreakDiff
                    : null;
                return (
                  <tr
                    key={row.userId}
                    className={`border-t border-line ${row.userId === currentUserId ? "bg-gold/10" : ""}`}
                  >
                    <td className="px-2 py-2 tabular-nums sm:px-4 sm:py-3">{index + 1}</td>
                    <td className="max-w-[8rem] truncate px-2 py-2 font-medium sm:max-w-none sm:px-4 sm:py-3">
                      {row.name}
                      {leading ? (
                        <span className="ml-2 text-sm font-normal text-gold">Winner</span>
                      ) : null}
                    </td>
                    <td className="px-2 py-2 tabular-nums sm:px-4 sm:py-3">{row.total}</td>
                    <td className="px-2 py-2 tabular-nums text-muted sm:px-4 sm:py-3">{row.remaining}</td>
                    <td className="px-2 py-2 tabular-nums text-muted sm:px-4 sm:py-3">
                      {!lastLocked
                        ? "Hidden"
                        : row.tiebreaker === null
                          ? "—"
                          : tbDiff === null
                            ? row.tiebreaker
                            : `${row.tiebreaker} · ±${tbDiff}`}
                    </td>
                    <td className="px-2 py-2 text-muted sm:px-4 sm:py-3">
                      {row.submitted ? "In" : `${row.pickCount} saved`}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        {lastGame ? (
          <p className="border-t border-line px-3 py-2 text-sm text-muted sm:px-4">
            Tiebreaker is the combined score of the last kickoff ({lastGame.awayAbbrev}{" "}
            {lastGame.neutralSite ? "vs" : "@"} {lastGame.homeAbbrev}
            {combined !== null ? ` · actual ${combined}` : ""}).
          </p>
        ) : null}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-serif text-xl text-white">Games</h2>
        {games.map((game) => (
          <GameResultCard
            key={game.id}
            game={game}
            entries={entries}
            locked={isGameLocked(game.kickoff, game.status, now)}
            currentUserId={currentUserId}
            combinedScore={lastGame?.id === game.id ? combined : null}
          />
        ))}
      </section>
    </div>
  );
}

function GameResultCard({
  game,
  entries,
  locked,
  currentUserId,
  combinedScore,
}: {
  game: Game;
  entries: FullEntry[];
  locked: boolean;
  currentUserId: string;
  combinedScore: number | null;
}) {
  const picks = entries
    .map((entry) => {
      const pick = entry.picks.find((p) => p.gameId === game.id);
      if (!pick) return null;
      const scored = scorePick(pick, game);
      return { entry, pick, scored };
    })
    .filter((row) => row !== null)
    .sort((a, b) => b.pick.confidence - a.pick.confidence);

  const vs = game.neutralSite ? "vs" : "@";
  const hasScore = game.homeScore !== null && game.awayScore !== null;
  const awayWon = game.winnerAbbrev === game.awayAbbrev;
  const homeWon = game.winnerAbbrev === game.homeAbbrev;

  return (
    <article className="ticket-card rounded-xl border border-line border-l-4 border-l-forest bg-card p-3 sm:p-5">
      <div className="mb-4 flex flex-col gap-2">
        <span className="text-sm text-muted">
          {formatKickoff(game.kickoff)}
          {game.status === "in" ? " · Live" : game.status === "post" ? " · Final" : ""}
          {combinedScore !== null ? ` · Combined ${combinedScore}` : ""}
        </span>
        <h3 className="min-w-0 text-lg font-medium">
          <span className="sr-only">
            {game.awayAbbrev}
            {hasScore ? ` ${game.awayScore}` : ""} {vs} {game.homeAbbrev}
            {hasScore ? ` ${game.homeScore}` : ""}
            {game.status === "post" && !game.winnerAbbrev ? " Tie" : ""}
          </span>
          <span className="flex flex-col gap-2 sm:grid sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center sm:gap-3">
            <ResultTeam
              align="away"
              abbrev={game.awayAbbrev}
              name={game.awayName}
              logo={game.awayLogo}
              record={game.awayRecord}
              score={game.awayScore}
              won={awayWon}
            />
            <span className="hidden px-1 text-center text-sm font-medium text-muted sm:block">
              {vs}
            </span>
            <ResultTeam
              align="home"
              abbrev={game.homeAbbrev}
              name={game.homeName}
              logo={game.homeLogo}
              record={game.homeRecord}
              score={game.homeScore}
              won={homeWon}
            />
          </span>
          <span className="mt-2 flex flex-wrap items-center gap-2">
            <MatchupBadge
              homeAbbrev={game.homeAbbrev}
              awayAbbrev={game.awayAbbrev}
              neutralSite={game.neutralSite}
              venueName={game.venueName}
              venueCity={game.venueCity}
              venueCountry={game.venueCountry}
            />
            {game.status === "post" && !game.winnerAbbrev ? (
              <span className="text-sm font-normal text-muted">Tie</span>
            ) : null}
          </span>
        </h3>
      </div>
      {!locked ? (
        <p className="text-base text-muted">Picks stay hidden until kickoff.</p>
      ) : picks.length === 0 ? (
        <p className="text-base text-muted">No picks for this game.</p>
      ) : (
        <ul className="flex flex-col gap-1 text-base">
          {picks.map(({ entry, pick, scored }) => {
            const pickedHome = pick.teamAbbrev === game.homeAbbrev;
            return (
              <li
                key={entry.id}
                className={`flex items-center justify-between gap-2 rounded-md px-2 py-2 ${
                  entry.userId === currentUserId ? "bg-gold/10" : ""
                }`}
              >
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {entry.user.name}
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <TeamLogo
                      src={pickedHome ? game.homeLogo : game.awayLogo}
                      abbrev={pick.teamAbbrev}
                      size="sm"
                    />
                    <span className="text-muted">
                      {pick.teamAbbrev} · {pick.confidence}
                    </span>
                  </span>
                </span>
                <span
                  className={
                    scored.final
                      ? scored.correct
                        ? "tabular-nums text-win"
                        : "tabular-nums text-loss"
                      : "tabular-nums text-muted"
                  }
                >
                  {scored.final
                    ? scored.correct
                      ? `+${scored.points}`
                      : `-${pick.confidence}`
                    : "—"}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
}

function ResultTeam({
  align,
  abbrev,
  name,
  logo,
  record,
  score,
  won,
}: {
  align: "away" | "home";
  abbrev: string;
  name: string;
  logo: string | null;
  record: string | null;
  score: number | null;
  won: boolean;
}) {
  const faded = score !== null && !won;
  const markSm = <TeamLogo src={logo} abbrev={abbrev} size="sm" />;
  const markMd = <TeamLogo src={logo} abbrev={abbrev} size="md" />;
  const label = (
    <span className="min-w-0">
      <span className="block text-sm font-semibold leading-tight sm:text-base">{abbrev}</span>
      <span className="hidden truncate text-sm text-muted sm:block">{record ?? name}</span>
    </span>
  );
  const points =
    score !== null ? (
      <span
        className={`w-8 shrink-0 text-center text-2xl font-semibold tabular-nums leading-none sm:w-10 sm:text-3xl ${
          faded ? "text-muted" : "text-forest"
        }`}
      >
        {score}
      </span>
    ) : null;

  return (
    <span className="min-w-0">
      <span className="flex min-w-0 items-center gap-2 sm:hidden">
        {markSm}
        {label}
        {points ? <span className="ml-auto">{points}</span> : null}
      </span>
      <span
        className={`hidden min-w-0 items-center gap-2 overflow-hidden sm:flex ${
          align === "away" ? "justify-end" : "justify-start"
        }`}
      >
        {align === "away" ? (
          <>
            {markMd}
            {label}
            {points}
          </>
        ) : (
          <>
            {points}
            {markMd}
            {label}
          </>
        )}
      </span>
    </span>
  );
}
