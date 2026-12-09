import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { listMembers } from "@/app/actions/admin";
import { currentEspnWeek } from "@/lib/espn";
import { getWeekWithGames } from "@/lib/weeks";
import { prisma } from "@/lib/prisma";
import { sheetIsComplete } from "@/lib/scoring";
import { WeekAttendance, type AttendanceRow } from "@/components/WeekAttendance";
import { Nav } from "@/components/Nav";
import { CopyLink } from "@/components/CopyLink";
import {
  InviteForm,
  RefreshScoresButton,
  ResetPinButton,
  SyncWeekForm,
} from "@/components/AdminForms";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/");

  const { users, invites } = await listMembers();
  const headerList = await headers();
  const host = (
    headerList.get("x-forwarded-host") ??
    headerList.get("host") ??
    "localhost:3000"
  )
    .split(",")[0]
    ?.trim();
  const proto = headerList.get("x-forwarded-proto") ?? "http";
  const origin = (process.env.NEXTAUTH_URL ?? `${proto}://${host}`).replace(/\/$/, "");

  let espnYear = new Date().getFullYear();
  let espnWeek = 1;
  let espnType = 2;
  try {
    const current = await currentEspnWeek();
    espnYear = current.seasonYear;
    espnWeek = current.weekNumber;
    espnType = current.seasonType;
  } catch {
    // Keep calendar defaults if ESPN is unreachable.
  }

  const latestWeek = await prisma.week.findFirst({
    orderBy: [{ seasonYear: "desc" }, { weekNumber: "desc" }],
  });
  const boardWeek = await getWeekWithGames({});
  const weekEntries = boardWeek
    ? await prisma.entry.findMany({
        where: { weekId: boardWeek.id },
        include: { picks: true },
      })
    : [];
  const attendance: AttendanceRow[] = boardWeek
    ? users.map((member) => {
        const entry = weekEntries.find((item) => item.userId === member.id);
        if (!entry) {
          return { userId: member.id, name: member.name, status: "missing", pickCount: 0 };
        }
        return {
          userId: member.id,
          name: member.name,
          status: sheetIsComplete(boardWeek.games.length, entry.picks, entry.tiebreaker)
            ? "in"
            : "draft",
          pickCount: entry.picks.length,
        };
      })
    : [];

  return (
    <div className="flex min-h-full flex-col">
      <Nav name={user.name ?? "Family"} role={user.role} />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-3 py-5 sm:px-4 sm:py-8">
        <div>
          <h1 className="font-serif text-2xl text-white sm:text-3xl">Commissioner</h1>
          <p className="mt-1 text-base text-white/85">
            Invite people and load the week’s games. Scores update on their own on game
            day; you can still force a refresh here.
          </p>
        </div>

        {boardWeek ? (
          <WeekAttendance
            year={boardWeek.seasonYear}
            weekNumber={boardWeek.weekNumber}
            seasonType={boardWeek.seasonType}
            gameCount={boardWeek.games.length}
            rows={attendance}
          />
        ) : (
          <p className="text-base text-white/85">
            Sync a week to see who has submitted and who is still missing.
          </p>
        )}

        <InviteForm origin={origin} />

        <SyncWeekForm defaultYear={espnYear} defaultWeek={espnWeek} defaultType={espnType} />

        <RefreshScoresButton weekId={latestWeek?.id ?? null} />

        <section className="rounded-xl border border-line bg-card p-4">
          <h2 className="font-serif text-xl">Family</h2>
          <ul className="mt-3 divide-y divide-line">
            {users.map((member) => (
              <li
                key={member.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-base"
              >
                <span>
                  <span className="font-medium">{member.name}</span>
                  <span className="ml-2 text-muted">{member.role}</span>
                </span>
                <ResetPinButton userId={member.id} name={member.name} origin={origin} />
              </li>
            ))}
          </ul>
        </section>

        {invites.length > 0 ? (
          <section className="rounded-xl border border-line bg-card p-4">
            <h2 className="font-serif text-xl">Open invites</h2>
            <ul className="mt-3 flex flex-col gap-4">
              {invites.map((invite) => (
                <li key={invite.id}>
                  <p className="mb-1 text-sm font-medium">
                    {invite.name}
                    {invite.resetsUserId ? (
                      <span className="ml-2 text-sm font-normal text-muted">PIN reset</span>
                    ) : null}
                  </p>
                  <CopyLink url={`${origin}/invite/${invite.token}`} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>
    </div>
  );
}
