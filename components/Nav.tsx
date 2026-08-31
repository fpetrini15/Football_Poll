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
          ? "relative flex min-h-11 flex-1 items-center justify-center px-1.5 py-2 text-sm font-semibold text-forest sm:px-3.5 sm:text-base"
          : "relative flex min-h-11 flex-1 items-center justify-center px-1.5 py-2 text-sm text-forest/85 hover:bg-forest/10 hover:text-forest sm:px-3.5 sm:text-base"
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
    <header className="field-bar sticky top-0 z-20 border-b-4 border-gold pt-[env(safe-area-inset-top)] text-forest shadow-md">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between gap-2 px-3 py-2 sm:px-4 sm:py-3.5">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2 font-serif text-xl tracking-tight sm:gap-3 sm:text-2xl"
          >
            <FootballMark className="h-8 w-8 shrink-0 sm:h-11 sm:w-11" />
            <span className="truncate">Family NFL Poll</span>
          </Link>
          <div className="flex shrink-0 items-center gap-1">
            <span className="hidden max-w-36 truncate text-base text-forest/65 sm:inline">
              {name}
            </span>
            <button
              type="button"
              className="rounded-md px-2.5 py-2 text-sm text-forest/80 hover:bg-forest/10 hover:text-forest sm:px-3.5 sm:text-base"
              onClick={() => {
                if (confirmLeave()) {
                  signOut({ callbackUrl: "/login" });
                }
              }}
            >
              Sign out
            </button>
          </div>
        </div>
        <nav className="flex items-stretch border-t border-forest/15 px-1 sm:px-2">
          <NavTab href="/">Picks</NavTab>
          <NavTab href={`/results${yearQuery}`}>Results</NavTab>
          <NavTab href={`/standings${yearQuery}`}>Standings</NavTab>
          {role === "admin" ? <NavTab href="/admin">Admin</NavTab> : null}
        </nav>
      </div>
    </header>
  );
}
