import type { NextConfig } from "next";
import path from "path";
import { loadEnvConfig } from "@next/env";

// Load unified root .env
loadEnvConfig(path.resolve(process.cwd(), ".."));
loadEnvConfig(process.cwd());

const backendInternalUrl =
  process.env.BACKEND_INTERNAL_URL?.replace(/\/+$/, "") ||
  (process.env.NODE_ENV === "production" ? "http://backend:5000" : "http://localhost:5000");

const destination = backendInternalUrl.endsWith("/api/v1")
  ? `${backendInternalUrl}/:path*`
  : `${backendInternalUrl}/api/v1/:path*`;

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    proxyTimeout: 120000,
    proxyClientMaxBodySize: "50mb",
  },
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

