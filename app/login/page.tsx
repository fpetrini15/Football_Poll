import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser, userCount } from "@/lib/session";
import { FootballMark } from "@/components/FootballMark";
import { SignInForm } from "@/components/SignInForm";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect("/");

  const count = await userCount();
  if (count === 0) redirect("/setup");

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col justify-center px-4 py-8 sm:py-16">
      <div className="ticket-card rounded-2xl border border-line bg-card p-5 sm:p-8">
        <FootballMark className="mb-3 h-14 w-14 sm:h-16 sm:w-16" />
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl">Family NFL Poll</h1>
        <p className="mb-6 mt-2 text-base text-muted">Sign in with your name and PIN.</p>
        <SignInForm />
        <p className="mt-6 text-center text-base text-muted">
          New? Ask the commissioner for an invite link. Forgot your PIN? Ask them for a
          reset link.
        </p>
        <p className="mt-2 text-center text-base">
          <Link className="text-forest underline" href="/setup">
            First one here?
          </Link>
        </p>
      </div>
    </main>
  );
}
