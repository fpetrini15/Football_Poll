"use client";

import { useActionState, useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { createAdminAccount, type ActionResult } from "@/app/actions/auth";

export function SetupForm() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(
    createAdminAccount,
    null,
  );

  useEffect(() => {
    if (state && "ok" in state) {
      void (async () => {
        const result = await signIn("credentials", {
          name: state.name,
          pin,
          redirect: false,
        });
        if (!result?.error) {
          router.push("/");
          router.refresh();
        }
      })();
    }
  }, [state, pin, router]);

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-base">
        Your name
        <input
          name="name"
          required
          minLength={2}
          maxLength={40}
          className="rounded-md border border-line bg-white px-3 py-3 text-lg"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-base">
        PIN (4–8 digits)
        <input
          name="pin"
          type="password"
          inputMode="numeric"
          required
          pattern="\d{4,8}"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          className="rounded-md border border-line bg-white px-3 py-3 text-lg tracking-widest"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-base">
        Confirm PIN
        <input
          name="confirm"
          type="password"
          inputMode="numeric"
          required
          pattern="\d{4,8}"
          className="rounded-md border border-line bg-white px-3 py-3 text-lg tracking-widest"
        />
      </label>
      {state && "error" in state ? <p className="text-base text-loss">{state.error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-forest px-5 py-3 text-lg font-medium text-white hover:bg-forest-2 disabled:opacity-60"
      >
        {pending ? "Creating…" : "Create admin account"}
      </button>
    </form>
  );
}
