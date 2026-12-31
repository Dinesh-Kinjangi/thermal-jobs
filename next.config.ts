import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/thermal-jobs",
  env: { NEXT_PUBLIC_BASE_PATH: "/thermal-jobs" },
  images: { unoptimized: true },
  devIndicators: false,
};

export default nextConfig;
