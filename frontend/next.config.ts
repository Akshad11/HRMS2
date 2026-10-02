import type { NextConfig } from "next";
import path from "path";
import { loadEnvConfig } from "@next/env";

// Load unified root .env
loadEnvConfig(path.resolve(process.cwd(), ".."));
loadEnvConfig(process.cwd());

const backendInternalUrl =
  process.env.BACKEND_INTERNAL_URL?.replace(/\/+$/, "") ||
  "http://localhost:5000";

const destination = backendInternalUrl.endsWith("/api/v1")
  ? `${backendInternalUrl}/:path*`
  : `${backendInternalUrl}/api/v1/:path*`;

const nextConfig: NextConfig = {
  output: "standalone",
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination,
      },
    ];
  },
};

export default nextConfig;

