import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdf-parse", "mammoth", "xlsx", "jszip", "fast-xml-parser"],
};

export default nextConfig;
