import type { ReactNode } from "react";
import { classifyMatchup, rivalryName, venueLabel, venueTitle } from "@/lib/nfl";

function Badge({
  title,
  className,
  children,
}: {
  title: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold tracking-wide sm:px-2.5 sm:py-1 sm:text-sm ${className}`}
      title={title}
    >
      {children}
    </span>
  );
}

export function MatchupBadge({
  homeAbbrev,
  awayAbbrev,
  neutralSite = false,
  venueName,
  venueCity,
  venueCountry,
}: {
  homeAbbrev: string;
  awayAbbrev: string;
  neutralSite?: boolean;
  venueName?: string | null;
  venueCity?: string | null;
  venueCountry?: string | null;
}) {
  const kind = classifyMatchup(homeAbbrev, awayAbbrev);
  const rivalry = rivalryName(homeAbbrev, awayAbbrev);
  const place = venueLabel(venueCity, venueCountry);
  const conferenceBadge =
    kind?.type === "division" ? (
      <Badge
        title={`${kind.division} division game`}
        className="border-gold/50 bg-gold/15 text-ink"
      >
        <span aria-hidden="true">◆</span>
        Div · {kind.division}
      </Badge>
    ) : kind?.type === "conference" ? (
      <Badge
        title={`${kind.conference} conference game`}
        className="border-forest/25 bg-forest/10 text-forest"
      >
        <span aria-hidden="true">●</span>
        {kind.conference}
      </Badge>
    ) : null;

  if (!rivalry && !conferenceBadge && !neutralSite) return null;

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {rivalry ? (
        <Badge title={`${rivalry} rivalry`} className="border-loss/40 bg-loss/10 text-loss">
          <span aria-hidden="true">🔥</span>
          {rivalry}
        </Badge>
      ) : null}
      {neutralSite ? (
        <Badge
          title={venueTitle(venueName, venueCity, venueCountry)}
          className="border-ink/20 bg-ink/5 text-ink"
        >
          <span aria-hidden="true">✈</span>
          {place ? `Neutral · ${place}` : "Neutral site"}
        </Badge>
      ) : null}
      {conferenceBadge}
    </span>
  );
}

export function MatchupLegend() {
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/85">
      <span className="inline-flex items-center gap-1">
        <span aria-hidden="true">🔥</span> Rivalry
      </span>
      <span className="inline-flex items-center gap-1">
        <span className="text-gold-2">◆</span> Division game
      </span>
      <span className="inline-flex items-center gap-1">
        <span className="text-white">●</span> Same conference
      </span>
      <span className="inline-flex items-center gap-1">
        <span aria-hidden="true">✈</span> Neutral site
      </span>
    </p>
  );
}
