import type { NextConfig } from "next";
import { parseDevOrigins } from "./lib/dev-origins";

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: false,
  },
  // Disable git integration
  experimental: {
    disableOptimizedLoading: true,
  },
  // Enable cross-origin HMR for mobile development from MacBook Pro
  // Allows iPhone/iPad on same network to receive live updates
  // Set ALLOWED_DEV_ORIGINS in .env.local (see .env.example)
  allowedDevOrigins: parseDevOrigins(process.env.ALLOWED_DEV_ORIGINS),
  // Enable Turbopack for both development and builds (stable configuration)
  turbopack: {
    rules: {
      "*.svg": ["@svgr/webpack"],
    },
  },
  // Enable standalone output mode for production Docker deployment
  output: 'standalone',
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'assets.nhle.com',
        pathname: '/logos/nhl/svg/**',
      },
      {
        protocol: 'https',
        hostname: 'assets.nhle.com',
        pathname: '/logos/ntl/svg/**',
      },
      {
        protocol: 'https',
        hostname: 'assets.nhle.com',
        pathname: '/logos/default/**',
      },
      {
        protocol: 'https',
        hostname: 'assets.nhle.com',
        pathname: '/special_event_season/**',
      }
    ],
  },
};

export default nextConfig; 