import { redirect } from "next/navigation";
import { getSessionUser, userCount } from "@/lib/session";
import { getWeekWithGames } from "@/lib/weeks";
import { weekLabel } from "@/lib/nfl";
import { prisma } from "@/lib/prisma";
import { Nav } from "@/components/Nav";
import { WeekPager } from "@/components/WeekPager";
import { PickSheet } from "@/components/PickSheet";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; week?: string; type?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) {
    const count = await userCount();
    redirect(count === 0 ? "/setup" : "/login");
  }

  const query = await searchParams;
  const week = await getWeekWithGames(query);
  const entry = week
    ? await prisma.entry.findUnique({
        where: { userId_weekId: { userId: user.id, weekId: week.id } },
        include: { picks: true },
      })
    : null;

  return (
    <div className="flex min-h-full flex-col">
      <Nav name={user.name ?? "Family"} role={user.role} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-3 py-5 sm:px-4 sm:py-8">
        {week ? (
          <>
            <WeekPager
              path="/"
              year={week.seasonYear}
              week={week.weekNumber}
              seasonType={week.seasonType}
              weekTitle={weekLabel(week.weekNumber, week.seasonType)}
            />
            {week.games.length === 0 ? (
              <p className="text-white/85">No games stored for this week yet.</p>
            ) : (
              <PickSheet
                weekId={week.id}
                games={week.games}
                initialPicks={entry?.picks ?? []}
                initialTiebreaker={entry?.tiebreaker ?? null}
                submittedAt={entry?.submittedAt ?? null}
              />
            )}
          </>
        ) : (
          <EmptyWeek isAdmin={user.role === "admin"} />
        )}
      </main>
    </div>
  );
}

function EmptyWeek({ isAdmin }: { isAdmin: boolean }) {
  return (
    <div className="rounded-xl border border-line bg-card p-6">
      <h1 className="font-serif text-2xl">No week on the board</h1>
      <p className="mt-2 text-muted">
        {isAdmin
          ? "Open Admin and sync this week from ESPN so everyone can fill out a sheet."
          : "The week hasn’t been posted yet. Check back after the commissioner loads the games."}
      </p>
    </div>
  );
}
