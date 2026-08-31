import type { SeasonRow } from "@/lib/scoring";

export function StandingsTable({ rows }: { rows: SeasonRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="ticket-card rounded-xl border border-line bg-card px-4 py-6 text-center text-muted">
        Standings show up after people submit a week.
      </div>
    );
  }

  return (
    <>
      <ol className="ticket-card divide-y divide-line overflow-hidden rounded-xl border border-line bg-card sm:hidden">
        {rows.map((row, index) => (
          <li key={row.userId} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-2 gap-y-0.5 px-3 py-3">
            <span className="tabular-nums text-muted">{index + 1}</span>
            <span className="min-w-0 truncate font-medium">{row.name}</span>
            <span aria-hidden />
            <span className="text-sm leading-snug text-muted">
              <span className="tabular-nums">{row.totalPoints}</span> pts
              <span className="mx-1.5 text-line">·</span>
              <span className="tabular-nums">{row.weeklyWins}</span> weekly wins
              <span className="mx-1.5 text-line">·</span>
              <span className="tabular-nums">{row.weeksPlayed}</span> weeks
            </span>
          </li>
        ))}
      </ol>

      <div className="ticket-card hidden overflow-x-auto rounded-xl border border-line bg-card sm:block">
        <table className="w-full min-w-[28rem] text-left text-base">
          <thead className="bg-paper text-forest">
            <tr>
              <th className="px-4 py-3 font-medium">#</th>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Pts</th>
              <th className="whitespace-nowrap px-4 py-3 font-medium">Weekly wins</th>
              <th className="px-4 py-3 font-medium">Weeks</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.userId} className="border-t border-line">
                <td className="px-4 py-3 tabular-nums">{index + 1}</td>
                <td className="px-4 py-3 font-medium">{row.name}</td>
                <td className="px-4 py-3 tabular-nums">{row.totalPoints}</td>
                <td className="px-4 py-3 tabular-nums">{row.weeklyWins}</td>
                <td className="px-4 py-3 tabular-nums text-muted">{row.weeksPlayed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
