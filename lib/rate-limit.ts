import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

const NAME_FAILURES = 5;
const IP_FAILURES = 15;
const LOCK_MS = 15 * 60 * 1000;

export async function clientIp() {
  const headerList = await headers();
  const forwarded = headerList.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return headerList.get("x-real-ip") ?? "unknown";
}

export function nameThrottleKey(name: string) {
  return `name:${name.trim().toLowerCase()}`;
}

export function ipThrottleKey(ip: string) {
  return `ip:${ip}`;
}

export type SignInGate = {
  locked: boolean;
  message?: string;
};

function lockMessage(lockedUntil: Date) {
  const minutes = Math.max(1, Math.ceil((lockedUntil.getTime() - Date.now()) / 60000));
  return `Too many sign-in attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`;
}

export async function getSignInGate(name: string, ip?: string): Promise<SignInGate> {
  const keys = [nameThrottleKey(name)];
  if (ip) keys.push(ipThrottleKey(ip));
  const rows = await prisma.authThrottle.findMany({
    where: { key: { in: keys } },
  });
  const now = Date.now();
  const locked = rows
    .map((row) => row.lockedUntil)
    .filter((until): until is Date => Boolean(until && until.getTime() > now))
    .sort((a, b) => b.getTime() - a.getTime())[0];
  if (!locked) return { locked: false };
  return { locked: true, message: lockMessage(locked) };
}

export async function recordSignInFailure(name: string, ip: string) {
  const now = new Date();
  await bumpThrottle(nameThrottleKey(name), NAME_FAILURES, now);
  await bumpThrottle(ipThrottleKey(ip), IP_FAILURES, now);
}

export async function recordSignInSuccess(name: string, ip: string) {
  await prisma.authThrottle.deleteMany({
    where: { key: { in: [nameThrottleKey(name), ipThrottleKey(ip)] } },
  });
}

async function bumpThrottle(key: string, limit: number, now: Date) {
  const existing = await prisma.authThrottle.findUnique({ where: { key } });
  if (existing?.lockedUntil && existing.lockedUntil.getTime() > now.getTime()) {
    return;
  }

  const failures = (existing?.failures ?? 0) + 1;
  const lockedUntil = failures >= limit ? new Date(now.getTime() + LOCK_MS) : null;
  await prisma.authThrottle.upsert({
    where: { key },
    create: { key, failures, lockedUntil },
    update: { failures, lockedUntil },
  });
}
