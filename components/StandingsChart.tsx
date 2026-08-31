"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { SeasonPointPath } from "@/lib/scoring";

const COLORS = [
  "#1c3a2a",
  "#c9a227",
  "#2b6cb0",
  "#9b3d3d",
  "#6b4c9a",
  "#c45c26",
  "#0f766e",
  "#1e3a5f",
  "#b45309",
  "#86198f",
];

const PAD = { top: 18, right: 12, bottom: 28, left: 36 };
const HEIGHT = 240;
const MIN_LABEL_PX = 28;

function niceMax(value: number) {
  if (value <= 0) return 10;
  const exp = 10 ** Math.floor(Math.log10(value));
  const scaled = value / exp;
  const nice = scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 5 ? 5 : 10;
  return nice * exp;
}

function playerColor(index: number) {
  return COLORS[index % COLORS.length] ?? COLORS[0];
}

function shouldShowWeekLabel(index: number, count: number, step: number, active: boolean) {
  if (active || index === 0 || index === count - 1) return true;
  if (step <= 1) return true;
  if (index % step !== 0) return false;
  return index >= step && count - 1 - index >= step;
}

export function StandingsChart({ path }: { path: SeasonPointPath }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [boxWidth, setBoxWidth] = useState(320);
  const [focusWeek, setFocusWeek] = useState<number | null>(null);
  const [focusPlayer, setFocusPlayer] = useState<string | null>(null);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const update = () => setBoxWidth(Math.max(240, Math.floor(el.clientWidth)));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const chart = useMemo(() => {
    const columns = path.weeks.length + 1;
    const width = boxWidth;
    const innerW = Math.max(1, width - PAD.left - PAD.right);
    const innerH = HEIGHT - PAD.top - PAD.bottom;
    const peak = Math.max(0, ...path.players.flatMap((player) => player.totals));
    const yMax = niceMax(peak);
    const xAt = (index: number) =>
      PAD.left + (columns <= 1 ? innerW / 2 : (index / (columns - 1)) * innerW);
    const yAt = (value: number) => PAD.top + innerH - (value / yMax) * innerH;
    const yTicks = [0, yMax / 2, yMax];
    const xSpacing = columns <= 1 ? innerW : innerW / (columns - 1);
    const labelStep = Math.max(1, Math.ceil(MIN_LABEL_PX / xSpacing));
    return { width, innerH, yMax, xAt, yAt, yTicks, labelStep };
  }, [path, boxWidth]);

  if (path.weeks.length === 0 || path.players.length === 0) return null;

  const weekIndex = focusWeek === null ? null : focusWeek;
  const readoutWeek = weekIndex === null ? null : path.weeks[weekIndex];

  return (
    <section className="ticket-card mt-10 overflow-hidden rounded-xl border border-line bg-card">
      <div className="border-b border-line bg-paper px-4 py-3">
        <h2 className="font-serif text-xl text-forest">Points over the season</h2>
        <p className="mt-1 text-sm text-muted">
          Running total after each regular-season week. Only final games count.
        </p>
      </div>

      <div ref={boxRef} className="w-full max-w-full px-2 pb-1 pt-3">
        <svg
          role="img"
          aria-label="Cumulative points by week for each player"
          viewBox={`0 0 ${chart.width} ${HEIGHT}`}
          className="h-[240px] w-full"
        >
          {chart.yTicks.map((tick) => (
            <g key={tick}>
              <line
                x1={PAD.left}
                x2={chart.width - PAD.right}
                y1={chart.yAt(tick)}
                y2={chart.yAt(tick)}
                stroke="#d4c6a6"
                strokeWidth="1"
              />
              <text
                x={PAD.left - 8}
                y={chart.yAt(tick)}
                textAnchor="end"
                dominantBaseline="middle"
                fill="#5c6754"
                fontSize="11"
              >
                {tick}
              </text>
            </g>
          ))}

          {weekIndex !== null ? (
            <line
              x1={chart.xAt(weekIndex + 1)}
              x2={chart.xAt(weekIndex + 1)}
              y1={PAD.top}
              y2={PAD.top + chart.innerH}
              stroke="#c9a227"
              strokeWidth="2"
              strokeDasharray="4 4"
            />
          ) : null}

          {path.weeks.map((week, index) => {
            const active = weekIndex === index;
            if (!shouldShowWeekLabel(index, path.weeks.length, chart.labelStep, active)) {
              return null;
            }
            return (
              <text
                key={week.weekNumber}
                x={chart.xAt(index + 1)}
                y={HEIGHT - 8}
                textAnchor="middle"
                fill={active ? "#1c3a2a" : "#5c6754"}
                fontSize="11"
                fontWeight={active ? 600 : 400}
              >
                {week.weekNumber}
              </text>
            );
          })}

          {path.players.map((player, playerIndex) => {
            const color = playerColor(playerIndex);
            const dimmed = Boolean(focusPlayer && focusPlayer !== player.userId);
            const values = [0, ...player.totals];
            const d = values
              .map((value, index) => `${index === 0 ? "M" : "L"} ${chart.xAt(index)} ${chart.yAt(value)}`)
              .join(" ");
            return (
              <g key={player.userId} opacity={dimmed ? 0.18 : 1}>
                <path d={d} fill="none" stroke={color} strokeWidth={dimmed ? 2 : 3} strokeLinejoin="round" />
                {values.map((value, index) => (
                  <circle
                    key={`${player.userId}-${index}`}
                    cx={chart.xAt(index)}
                    cy={chart.yAt(value)}
                    r={index > 0 && weekIndex === index - 1 ? 5.5 : 3.5}
                    fill={color}
                  />
                ))}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-4 pb-3">
        <span className="text-sm text-muted">Week</span>
        {path.weeks.map((week, index) => {
          const active = weekIndex === index;
          return (
            <button
              key={week.weekNumber}
              type="button"
              style={{ minHeight: "unset" }}
              onClick={() => setFocusWeek((current) => (current === index ? null : index))}
              className={
                active
                  ? "rounded-md bg-forest px-2.5 py-1 text-sm font-medium text-white"
                  : "rounded-md border border-line bg-white px-2.5 py-1 text-sm text-forest hover:border-gold"
              }
            >
              {week.weekNumber}
            </button>
          );
        })}
      </div>

      <p className="px-4 pb-3 text-sm leading-relaxed text-muted">
        {readoutWeek && weekIndex !== null
          ? `After week ${readoutWeek.weekNumber}: ${path.players
              .map((player) => `${player.name} ${player.totals[weekIndex] ?? 0}`)
              .join(" · ")}`
          : "Choose a week to see everyone’s running total."}
      </p>

      <ul className="flex flex-wrap gap-2 border-t border-line px-4 py-3">
        {path.players.map((player, index) => {
          const color = playerColor(index);
          const active = focusPlayer === player.userId;
          const total = player.totals.at(-1) ?? 0;
          return (
            <li key={player.userId}>
              <button
                type="button"
                onClick={() => setFocusPlayer((current) => (current === player.userId ? null : player.userId))}
                style={{ minHeight: "unset" }}
                className={`flex items-center gap-2 rounded-md px-2 py-1 text-sm ${
                  active ? "bg-paper ring-2 ring-gold" : "hover:bg-paper"
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                <span className="font-medium">{player.name}</span>
                <span className="tabular-nums text-muted">{total}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
