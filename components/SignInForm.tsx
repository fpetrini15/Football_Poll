"use client";

import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { getSignInStatus } from "@/app/actions/auth";

export function SignInForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "");
    const pin = String(form.get("pin") ?? "");
    const gate = await getSignInStatus(name);
    if (gate.locked) {
      setPending(false);
      setError(gate.message ?? "Too many sign-in attempts. Try again later.");
      return;
    }
    const result = await signIn("credentials", {
      name,
      pin,
      redirect: false,
    });
    setPending(false);
    if (result?.error) {
      const after = await getSignInStatus(name);
      setError(
        after.locked
          ? (after.message ?? "Too many sign-in attempts. Try again later.")
          : "Name or PIN is incorrect.",
      );
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-base">
        Name
        <input
          name="name"
          autoComplete="username"
          required
          className="rounded-md border border-line bg-white px-3 py-3 text-lg"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-base">
        PIN
        <input
          name="pin"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          required
          className="rounded-md border border-line bg-white px-3 py-3 text-lg tracking-widest"
        />
      </label>
      {error ? <p className="text-base text-loss">{error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-forest px-5 py-3 text-lg font-medium text-white hover:bg-forest-2 disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
