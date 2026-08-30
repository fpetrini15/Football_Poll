"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { maybeRefreshWeek, syncWeekFromEspn } from "@/lib/espn";

export async function syncWeek(formData: FormData) {
  await requireAdmin();
  const year = Number(formData.get("year"));
  const week = Number(formData.get("week"));
  const seasonType = Number(formData.get("seasonType") || 2);

  if (!Number.isInteger(year) || !Number.isInteger(week) || week < 1 || week > 23) {
    return { error: "Pick a valid season year and week." };
  }

  try {
    const synced = await syncWeekFromEspn({
      year,
      week,
      seasonType,
      force: true,
    });
    revalidatePath("/");
    revalidatePath("/results");
    revalidatePath("/standings");
    revalidatePath("/admin");
    return { ok: true as const, weekId: synced.id };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not load ESPN schedule." };
  }
}

export async function refreshCurrentWeek(weekId: string) {
  await requireAdmin();
  try {
    await maybeRefreshWeek(weekId, true);
    revalidatePath("/");
    revalidatePath("/results");
    revalidatePath("/standings");
    revalidatePath("/admin");
    return { ok: true as const };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not refresh scores." };
  }
}

export async function listMembers() {
  await requireAdmin();
  const [users, invites] = await Promise.all([
    prisma.user.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.invite.findMany({
      where: { claimedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return { users, invites };
}
