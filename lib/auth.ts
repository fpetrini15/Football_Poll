import type { DefaultSession, NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  clientIp,
  getSignInGate,
  recordSignInFailure,
  recordSignInSuccess,
} from "@/lib/rate-limit";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      role: string;
    };
  }

  interface User {
    role: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: string;
  }
}

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  // Railway terminates TLS at the proxy. Honor the public URL so cookies
  // stay Secure on https and stay readable on local http.
  useSecureCookies: process.env.NEXTAUTH_URL?.startsWith("https://"),
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "PIN",
      credentials: {
        name: { label: "Name", type: "text" },
        pin: { label: "PIN", type: "password" },
      },
      async authorize(credentials) {
        const name = credentials?.name?.trim();
        const pin = credentials?.pin ?? "";
        if (!name || !pin) return null;

        const ip = await clientIp();
        const gate = await getSignInGate(name, ip);
        if (gate.locked) return null;

        const user = await prisma.user.findUnique({ where: { name } });
        const ok = user ? await bcrypt.compare(pin, user.pinHash) : false;
        if (!user || !ok) {
          await recordSignInFailure(name, ip);
          return null;
        }

        await recordSignInSuccess(name, ip);
        return { id: user.id, name: user.name, role: user.role };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.name = user.name;
      }
      if (!token.id && token.sub) token.id = token.sub;
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.id || token.sub || "";
      session.user.role = token.role;
      session.user.name = token.name;
      return session;
    },
  },
};

export function isValidPin(pin: string) {
  return /^\d{4,8}$/.test(pin);
}

export function isValidName(name: string) {
  const trimmed = name.trim();
  return trimmed.length >= 2 && trimmed.length <= 40;
}
