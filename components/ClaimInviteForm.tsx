"use client";

import { useActionState, useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { claimInvite, type ActionResult } from "@/app/actions/auth";

export function ClaimInviteForm({
  token,
  name,
  reset = false,
}: {
  token: string;
  name: string;
  reset?: boolean;
}) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [signInError, setSignInError] = useState("");
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(
    claimInvite,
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
          return;
        }
        setSignInError("PIN saved. Sign in from the login page with your name and new PIN.");
      })();
    }
  }, [state, pin, router]);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <p className="text-muted">
        {reset ? (
          <>
            Set a new PIN for <span className="font-medium text-ink">{name}</span>. Your old
            PIN will stop working.
          </>
        ) : (
          <>
            Welcome, <span className="font-medium text-ink">{name}</span>. Set a PIN so only
            you can change your picks.
          </>
        )}
      </p>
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
      {signInError ? <p className="text-base text-muted">{signInError}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-forest px-5 py-3 text-lg font-medium text-white hover:bg-forest-2 disabled:opacity-60"
      >
        {pending ? "Saving…" : reset ? "Save new PIN" : "Join the poll"}
      </button>
    </form>
  );
}
