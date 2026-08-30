"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { FootballMark } from "@/components/FootballMark";
import { useUnsavedChanges } from "@/components/UnsavedChanges";

function tabIsActive(pathname: string, href: string) {
  const path = href.split("?")[0] || "/";
  if (path === "/") return pathname === "/";
  return pathname === path || pathname.startsWith(`${path}/`);
}

function FieldGoalMark() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-x-[-0.55rem] top-full text-gold"
    >
      <span className="absolute inset-x-0 bottom-0 flex h-3 items-end">
        <span className="h-full w-[3.5px] rounded-[1px] bg-current" />
        <span className="h-[3.5px] flex-1 bg-current" />
        <span className="h-full w-[3.5px] rounded-[1px] bg-current" />
      </span>
      <span className="absolute left-1/2 top-0 h-2 w-[3.5px] -translate-x-1/2 bg-current" />
    </span>
  );
}

function NavTab({ href, children }: { href: string; children: string }) {
  const pathname = usePathname();
  const active = tabIsActive(pathname, href);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={
        active
          ? "relative rounded-md px-3.5 py-2 text-base font-semibold text-forest"
          : "relative rounded-md px-3.5 py-2 text-base text-forest/85 hover:bg-forest/10 hover:text-forest"
      }
    >
      <span className="relative inline-block">
        {children}
        {active ? <FieldGoalMark /> : null}
      </span>
    </Link>
  );
}

export function Nav({
  name,
  role,
  seasonYear,
}: {
  name: string;
  role: string;
  seasonYear?: number;
}) {
  const { confirmLeave } = useUnsavedChanges();
  const yearQuery = seasonYear ? `?year=${seasonYear}` : "";

  return (
    <header className="field-bar sticky top-0 z-20 border-b-4 border-gold text-forest shadow-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
        <Link href="/" className="flex items-center gap-3 font-serif text-2xl tracking-tight">
          <FootballMark className="h-11 w-11 shrink-0" />
          Family NFL Poll
        </Link>
        <nav className="flex flex-wrap items-center gap-1">
          <NavTab href="/">Picks</NavTab>
          <NavTab href={`/results${yearQuery}`}>Results</NavTab>
          <NavTab href={`/standings${yearQuery}`}>Standings</NavTab>
          {role === "admin" ? <NavTab href="/admin">Admin</NavTab> : null}
          <span className="ml-2 hidden text-base text-forest/65 sm:inline">{name}</span>
          <button
            type="button"
            className="rounded-md px-3.5 py-2 text-base text-forest/80 hover:bg-forest/10 hover:text-forest"
            onClick={() => {
              if (confirmLeave()) {
                signOut({ callbackUrl: "/login" });
              }
            }}
          >
            Sign out
          </button>
        </nav>
      </div>
    </header>
  );
}
