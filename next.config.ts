import type { NextConfig } from "next";

const root = process.cwd();

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: root,
  allowedDevOrigins: ["*.trycloudflare.com"],
  poweredByHeader: false,
  serverExternalPackages: ["playwright", "mongoose", "bcryptjs", "web-push", "agent-base", "https-proxy-agent"],
};

export default nextConfig;
