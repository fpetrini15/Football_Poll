"use server";

import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { isValidName, isValidPin } from "@/lib/auth";
import { clientIp, getSignInGate, type SignInGate } from "@/lib/rate-limit";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export type ActionResult = { error: string } | { ok: true; name: string };

export async function createAdminAccount(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const count = await prisma.user.count();
  if (count > 0) {
    return { error: "An admin account already exists. Sign in instead." };
  }

  const name = String(formData.get("name") ?? "");
  const pin = String(formData.get("pin") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (!isValidName(name)) {
    return { error: "Name must be 2–40 characters." };
  }
  if (!isValidPin(pin)) {
    return { error: "PIN must be 4–8 digits." };
  }
  if (pin !== confirm) {
    return { error: "PINs do not match." };
  }

  await prisma.user.create({
    data: {
      name: name.trim(),
      pinHash: await bcrypt.hash(pin, 10),
      role: "admin",
    },
  });

  return { ok: true, name: name.trim() };
}

export async function claimInvite(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  try {
    const token = String(formData.get("token") ?? "");
    const pin = String(formData.get("pin") ?? "");
    const confirm = String(formData.get("confirm") ?? "");

    if (!isValidPin(pin)) {
      return { error: "PIN must be 4–8 digits." };
    }
    if (pin !== confirm) {
      return { error: "PINs do not match." };
    }

    const invite = await prisma.invite.findUnique({ where: { token } });
    if (!invite || invite.claimedAt) {
      return { error: "This invite is invalid or already used." };
    }
    if (invite.expiresAt.getTime() < Date.now()) {
      return { error: "This invite has expired. Ask an admin for a new one." };
    }

    const pinHash = await bcrypt.hash(pin, 10);

    if (invite.resetsUserId) {
      const existing = await prisma.user.findUnique({ where: { id: invite.resetsUserId } });
      if (!existing) {
        return { error: "That account is gone. Ask the commissioner for a new invite." };
      }
      // The join invite already occupies claimedById (unique per user).
      await prisma.$transaction([
        prisma.user.update({
          where: { id: existing.id },
          data: { pinHash },
        }),
        prisma.invite.update({
          where: { id: invite.id },
          data: { claimedAt: new Date() },
        }),
      ]);
      return { ok: true, name: existing.name };
    }

    const taken = await prisma.user.findUnique({ where: { name: invite.name } });
    if (taken) {
      return { error: "That name is already taken. Ask the commissioner for a PIN reset link." };
    }

    const user = await prisma.user.create({
      data: {
        name: invite.name,
        pinHash,
        role: "member",
      },
    });

    await prisma.invite.update({
      where: { id: invite.id },
      data: { claimedAt: new Date(), claimedById: user.id },
    });

    return { ok: true, name: user.name };
  } catch (error) {
    return { error: writeError(error, "Could not save that PIN. Try the link again.") };
  }
}

async function resolveAdminUserId() {
  const admin = await requireAdmin();
  const byId = await prisma.user.findUnique({ where: { id: admin.id } });
  if (byId) return byId.id;
  if (admin.name) {
    const byName = await prisma.user.findUnique({ where: { name: admin.name } });
    if (byName) return byName.id;
  }
  return undefined;
}

function writeError(error: unknown, fallback: string) {
  const message = error instanceof Error ? error.message : "";
  if (message === "You need to sign in first." || message === "Admin only.") {
    return message;
  }
  if (message.includes("Foreign key constraint")) {
    return "Could not attach the invite to your account. Sign out, sign back in, and try again.";
  }
  return message || fallback;
}

export async function createInvite(formData: FormData) {
  try {
    const createdById = await resolveAdminUserId();
    const name = String(formData.get("name") ?? "").trim();
    if (!isValidName(name)) {
      return { error: "Name must be 2–40 characters." };
    }

    const existingUser = await prisma.user.findUnique({ where: { name } });
    if (existingUser) {
      return { error: `${name} already has an account.` };
    }

    const openInvite = await prisma.invite.findFirst({
      where: {
        name,
        claimedAt: null,
        resetsUserId: null,
        expiresAt: { gt: new Date() },
      },
    });
    if (openInvite) {
      return { token: openInvite.token, name: openInvite.name };
    }

    const invite = await prisma.invite.create({
      data: {
        name,
        token: randomBytes(24).toString("hex"),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        ...(createdById ? { createdById } : {}),
      },
    });

    revalidatePath("/admin");
    return { token: invite.token, name: invite.name };
  } catch (error) {
    return { error: writeError(error, "Could not create the invite.") };
  }
}

export async function getSignInStatus(name: string): Promise<SignInGate> {
  const trimmed = name.trim();
  if (!trimmed) return { locked: false };
  return getSignInGate(trimmed, await clientIp());
}

export async function createPinResetInvite(formData: FormData) {
  try {
    const createdById = await resolveAdminUserId();
    const userId = String(formData.get("userId") ?? "");
    const member = await prisma.user.findUnique({ where: { id: userId } });
    if (!member) {
      return { error: "That person is not on the poll." };
    }

    await prisma.invite.updateMany({
      where: {
        resetsUserId: member.id,
        claimedAt: null,
      },
      data: { expiresAt: new Date() },
    });

    const invite = await prisma.invite.create({
      data: {
        name: member.name,
        token: randomBytes(24).toString("hex"),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        resetsUserId: member.id,
        ...(createdById ? { createdById } : {}),
      },
    });

    revalidatePath("/admin");
    return { token: invite.token, name: member.name };
  } catch (error) {
    return { error: writeError(error, "Could not create the reset link.") };
  }
}
