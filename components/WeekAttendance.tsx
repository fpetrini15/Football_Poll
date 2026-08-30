import { weekLabel } from "@/lib/nfl";

export type AttendanceRow = {
  userId: string;
  name: string;
  status: "in" | "draft" | "missing";
  pickCount: number;
};

export function WeekAttendance({
  year,
  weekNumber,
  seasonType,
  gameCount,
  rows,
}: {
  year: number;
  weekNumber: number;
  seasonType: number;
  gameCount: number;
  rows: AttendanceRow[];
}) {
  const submitted = rows.filter((row) => row.status === "in");
  const drafts = rows.filter((row) => row.status === "draft");
  const missing = rows.filter((row) => row.status === "missing");

  return (
    <section className="ticket-card rounded-xl border border-line bg-card p-4">
      <h2 className="font-serif text-xl">This week’s sheet</h2>
      <p className="mb-4 text-base text-muted">
        {year} · {weekLabel(weekNumber, seasonType)} · {submitted.length} of {rows.length}{" "}
        submitted
      </p>
      <div className="grid gap-4 sm:grid-cols-3">
        <AttendanceColumn
          title="In"
          empty="Nobody has submitted yet."
          rows={submitted}
          detail={() => "Submitted"}
        />
        <AttendanceColumn
          title="Draft"
          empty="No unfinished sheets."
          rows={drafts}
          detail={(row) => `${row.pickCount}/${gameCount} picks`}
        />
        <AttendanceColumn
          title="Missing"
          empty="Everyone has started."
          rows={missing}
          detail={() => "No picks"}
        />
      </div>
    </section>
  );
}

function AttendanceColumn({
  title,
  empty,
  rows,
  detail,
}: {
  title: string;
  empty: string;
  rows: AttendanceRow[];
  detail: (row: AttendanceRow) => string;
}) {
  return (
    <div>
      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
        {title} ({rows.length})
      </h3>
      <ul className="mt-2 divide-y divide-line">
        {rows.length === 0 ? (
          <li className="flex items-baseline py-2 text-base text-muted">
            <span>{empty}</span>
          </li>
        ) : (
          rows.map((row) => (
            <li key={row.userId} className="flex items-baseline justify-between gap-2 py-2 text-base">
              <span className="font-medium">{row.name}</span>
              <span className="text-sm text-muted">{detail(row)}</span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
