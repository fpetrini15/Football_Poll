import type { NextConfig } from "next";

const publicHost = (() => {
  try {
    return process.env.NEXTAUTH_URL ? new URL(process.env.NEXTAUTH_URL).host : null;
  } catch {
    return null;
  }
})();

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins: [
        "footballpoll-production.up.railway.app",
        "*.up.railway.app",
        ...(publicHost ? [publicHost] : []),
      ],
    },
  },
};

export default nextConfig;
