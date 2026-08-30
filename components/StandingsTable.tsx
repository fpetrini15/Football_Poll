import type { SeasonRow } from "@/lib/scoring";

export function StandingsTable({ rows }: { rows: SeasonRow[] }) {
  return (
    <div className="ticket-card overflow-x-auto rounded-xl border border-line bg-card">
      <table className="w-full min-w-[28rem] text-left text-base">
        <thead className="bg-paper text-forest">
          <tr>
            <th className="px-4 py-3 font-medium">#</th>
            <th className="px-4 py-3 font-medium">Name</th>
            <th className="px-4 py-3 font-medium">Points</th>
            <th className="px-4 py-3 font-medium">Weekly wins</th>
            <th className="px-4 py-3 font-medium">Weeks</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-muted">
                Standings show up after people submit a week.
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={row.userId} className="border-t border-line">
                <td className="px-4 py-3 tabular-nums">{index + 1}</td>
                <td className="px-4 py-3 font-medium">{row.name}</td>
                <td className="px-4 py-3 tabular-nums">{row.totalPoints}</td>
                <td className="px-4 py-3 tabular-nums">{row.weeklyWins}</td>
                <td className="px-4 py-3 tabular-nums text-muted">{row.weeksPlayed}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
