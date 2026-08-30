import { currentEspnWeek, syncWeekFromEspn } from "../lib/espn";

async function main() {
  const current = await currentEspnWeek();
  const week = await syncWeekFromEspn({
    year: current.seasonYear,
    week: current.weekNumber,
    seasonType: current.seasonType,
    force: true,
  });
  console.log(
    JSON.stringify({
      seasonYear: week.seasonYear,
      weekNumber: week.weekNumber,
      seasonType: week.seasonType,
      games: current.games.length,
      firstKickoff: current.games[0]?.kickoff,
    }),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
