"use client";

import { useActionState, useState } from "react";
import { createInvite, createPinResetInvite } from "@/app/actions/auth";
import { syncWeek, refreshCurrentWeek } from "@/app/actions/admin";
import { CopyLink } from "@/components/CopyLink";

type InviteState = { error: string } | { token: string; name: string } | null;

async function inviteAction(
  _prev: InviteState,
  formData: FormData,
): Promise<InviteState> {
  return createInvite(formData);
}

export function InviteForm({ origin }: { origin: string }) {
  const [state, action, pending] = useActionState(inviteAction, null);

  return (
    <div className="rounded-xl border border-line bg-card p-4">
      <h2 className="font-serif text-xl">Invite family</h2>
      <p className="mb-4 text-base text-muted">
        Send them the link. They set a PIN and that sheet is theirs.
      </p>
      <form action={action} className="flex flex-col gap-3 sm:flex-row">
        <input
          name="name"
          required
          minLength={2}
          placeholder="Name"
          className="flex-1 rounded-md border border-line bg-white px-3 py-3 text-lg"
        />
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-md bg-forest px-5 py-3 text-base text-white hover:bg-forest-2 disabled:opacity-60 sm:w-auto"
        >
          {pending ? "Creating…" : "Create invite"}
        </button>
      </form>
      {state && "error" in state ? (
        <p className="mt-3 text-sm text-loss">{state.error}</p>
      ) : null}
      {state && "token" in state ? (
        <div className="mt-4">
          <p className="mb-2 text-sm">
            Invite for <strong>{state.name}</strong>
          </p>
          <CopyLink url={`${origin}/invite/${state.token}`} />
        </div>
      ) : null}
    </div>
  );
}

type SyncState = { error: string } | { ok: true; weekId: string } | null;

async function syncAction(_prev: SyncState, formData: FormData): Promise<SyncState> {
  const result = await syncWeek(formData);
  if ("error" in result && result.error) return { error: result.error };
  if ("ok" in result) return result;
  return { error: "Could not sync." };
}

export function SyncWeekForm({
  defaultYear,
  defaultWeek,
  defaultType,
}: {
  defaultYear: number;
  defaultWeek: number;
  defaultType: number;
}) {
  const [state, action, pending] = useActionState(syncAction, null);

  return (
    <div className="rounded-xl border border-line bg-card p-4">
      <h2 className="font-serif text-xl">Load week from ESPN</h2>
      <p className="mb-4 text-base text-muted">
        The current week loads itself from ESPN when someone opens Picks. Use this to pull a
        specific past or upcoming week, or to force a refresh.
      </p>
      <form action={action} className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end">
        <label className="text-base">
          Year
          <input
            name="year"
            type="number"
            defaultValue={defaultYear}
            className="mt-1 block w-full rounded-md border border-line bg-white px-3 py-3 text-lg sm:w-28"
          />
        </label>
        <label className="text-base">
          Week
          <input
            name="week"
            type="number"
            min={1}
            max={23}
            defaultValue={defaultWeek}
            className="mt-1 block w-full rounded-md border border-line bg-white px-3 py-3 text-lg sm:w-24"
          />
        </label>
        <label className="col-span-2 text-base sm:col-span-1">
          Season
          <select
            name="seasonType"
            defaultValue={String(defaultType)}
            className="mt-1 block w-full rounded-md border border-line bg-white px-3 py-3 text-lg sm:w-auto"
          >
            <option value="2">Regular</option>
            <option value="1">Preseason</option>
            <option value="3">Playoffs</option>
          </select>
        </label>
        <button
          type="submit"
          disabled={pending}
          className="col-span-2 rounded-md bg-forest px-5 py-3 text-base text-white hover:bg-forest-2 disabled:opacity-60 sm:col-span-1"
        >
          {pending ? "Loading…" : "Sync week"}
        </button>
      </form>
      {state && "error" in state ? (
        <p className="mt-3 text-sm text-loss">{state.error}</p>
      ) : null}
      {state && "ok" in state ? (
        <p className="mt-3 text-sm text-win">Week loaded.</p>
      ) : null}
    </div>
  );
}

export function ResetPinButton({
  userId,
  name,
  origin,
}: {
  userId: string;
  name: string;
  origin: string;
}) {
  const [state, setState] = useState<InviteState>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="flex flex-col items-end gap-2">
      <form
        action={async (formData) => {
          setPending(true);
          const result = await createPinResetInvite(formData);
          setPending(false);
          setState(result);
        }}
      >
        <input type="hidden" name="userId" value={userId} />
        <button
          type="submit"
          disabled={pending}
          className="rounded-md px-3 py-2 text-base text-forest hover:bg-forest/5 disabled:opacity-60"
        >
          {pending ? "Creating…" : "Reset PIN"}
        </button>
      </form>
      {state && "error" in state ? <p className="text-sm text-loss">{state.error}</p> : null}
      {state && "token" in state ? (
        <div className="w-full max-w-sm">
          <p className="mb-1 text-sm text-muted">New PIN link for {name}</p>
          <CopyLink url={`${origin}/invite/${state.token}`} />
        </div>
      ) : null}
    </div>
  );
}

export function RefreshScoresButton({ weekId }: { weekId: string | null }) {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  return (
    <div className="rounded-xl border border-line bg-card p-4">
      <h2 className="font-serif text-xl">Refresh scores</h2>
      <p className="mb-4 text-base text-muted">
        After kickoff, pull the latest scores from ESPN so Results and Standings catch up.
        Games lock on their own; this just updates winners and points.
      </p>
      <button
        type="button"
        disabled={!weekId || pending}
        onClick={async () => {
          if (!weekId) return;
          setPending(true);
          const result = await refreshCurrentWeek(weekId);
          setPending(false);
          setMessage("error" in result && result.error ? result.error : "Scores updated.");
        }}
        className="rounded-md bg-forest px-5 py-3 text-base text-white hover:bg-forest-2 disabled:opacity-60"
      >
        {pending ? "Refreshing…" : "Refresh scores"}
      </button>
      {!weekId ? (
        <p className="mt-3 text-sm text-muted">Load a week first.</p>
      ) : message ? (
        <p className="mt-3 text-sm text-muted">{message}</p>
      ) : null}
    </div>
  );
}
