import { redirect } from "next/navigation";
import { getSessionUser, userCount } from "@/lib/session";
import { FootballMark } from "@/components/FootballMark";
import { SetupForm } from "@/components/SetupForm";

export default async function SetupPage() {
  const user = await getSessionUser();
  if (user) redirect("/");

  const count = await userCount();
  if (count > 0) redirect("/login");

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col justify-center px-4 py-8 sm:py-16">
      <div className="ticket-card rounded-2xl border border-line bg-card p-5 sm:p-8">
        <FootballMark className="mb-3 h-14 w-14 sm:h-16 sm:w-16" />
        <p className="text-base uppercase tracking-[0.2em] text-gold">Get started</p>
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl">Create the commissioner account</h1>
        <p className="mb-6 mt-2 text-base text-muted">
          You’re first, so this account can invite the family and load each week from ESPN.
        </p>
        <SetupForm />
      </div>
    </main>
  );
}
