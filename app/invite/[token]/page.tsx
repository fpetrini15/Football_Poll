import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { ClaimInviteForm } from "@/components/ClaimInviteForm";
import { FootballMark } from "@/components/FootballMark";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const user = await getSessionUser();
  const { token } = await params;
  const invite = await prisma.invite.findUnique({ where: { token } });
  if (!invite) notFound();

  const isReset = Boolean(invite.resetsUserId);
  if (user && (!isReset || user.id !== invite.resetsUserId)) {
    redirect("/");
  }

  const used = Boolean(invite.claimedAt);
  const expired = invite.expiresAt.getTime() < Date.now();

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col justify-center px-4 py-8 sm:py-16">
      <div className="ticket-card rounded-2xl border border-line bg-card p-5 sm:p-8">
        <FootballMark className="mb-3 h-14 w-14 sm:h-16 sm:w-16" />
        <p className="text-base uppercase tracking-[0.2em] text-gold">
          {isReset ? "PIN reset" : "You’re invited"}
        </p>
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl">
          {isReset ? "Choose a new PIN" : "Join the family poll"}
        </h1>
        {used || expired ? (
          <p className="mt-4 text-muted">
            {used
              ? "This link was already used. Sign in with your name and PIN."
              : "This link expired. Ask the commissioner for a new one."}
          </p>
        ) : (
          <div className="mt-6">
            <ClaimInviteForm token={invite.token} name={invite.name} reset={isReset} />
          </div>
        )}
      </div>
    </main>
  );
}
