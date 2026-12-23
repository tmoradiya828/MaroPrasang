import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["sharp", "exceljs", "satori"],
  outputFileTracingIncludes: {
    "/api/**": ["./assets/fonts/**/*"],
  },
};

export default nextConfig;
