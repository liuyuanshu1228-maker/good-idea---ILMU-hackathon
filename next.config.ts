import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `npm run dev` only: let a phone or laptop on the same Wi-Fi open the dev server by IP
  // (e.g. http://192.168.1.5:3000). Without this, Next blocks its own scripts and pages stay blank.
  allowedDevOrigins: ["10.*.*.*", "172.*.*.*", "192.168.*.*"],
};

export default nextConfig;
