import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins: [
        "footballpoll-production.up.railway.app",
        "*.up.railway.app",
      ],
    },
  },
};

export default nextConfig;
