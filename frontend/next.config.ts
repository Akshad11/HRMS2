import type { NextConfig } from "next";
import path from "path";
import { loadEnvConfig } from "@next/env";

// Load unified root .env
loadEnvConfig(path.resolve(process.cwd(), ".."));
loadEnvConfig(process.cwd());

const nextConfig: NextConfig = {
  output: "standalone",
};

export default nextConfig;
