import type { SeasonRow } from "@/lib/scoring";

export function StandingsTable({ rows }: { rows: SeasonRow[] }) {
  return (
    <div className="ticket-card overflow-x-auto rounded-xl border border-line bg-card">
      <table className="w-full text-left text-sm sm:min-w-[28rem] sm:text-base">
        <thead className="bg-paper text-forest">
          <tr>
            <th className="px-2 py-2 font-medium sm:px-4 sm:py-3">#</th>
            <th className="px-2 py-2 font-medium sm:px-4 sm:py-3">Name</th>
            <th className="px-2 py-2 font-medium sm:px-4 sm:py-3">Pts</th>
            <th className="px-2 py-2 font-medium sm:px-4 sm:py-3">
              <span className="sm:hidden">Wins</span>
              <span className="hidden sm:inline">Weekly wins</span>
            </th>
            <th className="px-2 py-2 font-medium sm:px-4 sm:py-3">Weeks</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
                <td colSpan={5} className="px-2 py-6 text-center text-muted sm:px-4">
                Standings show up after people submit a week.
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={row.userId} className="border-t border-line">
                <td className="px-2 py-2 tabular-nums sm:px-4 sm:py-3">{index + 1}</td>
                <td className="max-w-[8rem] truncate px-2 py-2 font-medium sm:max-w-none sm:px-4 sm:py-3">
                  {row.name}
                </td>
                <td className="px-2 py-2 tabular-nums sm:px-4 sm:py-3">{row.totalPoints}</td>
                <td className="px-2 py-2 tabular-nums sm:px-4 sm:py-3">{row.weeklyWins}</td>
                <td className="px-2 py-2 tabular-nums text-muted sm:px-4 sm:py-3">{row.weeksPlayed}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
