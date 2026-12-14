import path from "node:path";
import type { NextConfig } from "next";

const apiOrigin = process.env.API_DEV_ORIGIN;

const config: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.resolve(process.cwd(), ".."),
  transpilePackages: ["@lf/shared"],
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  // On the home server, Tailscale Serve sends /api to the Sync API. In development and in the
  // browser tests, the web app forwards /api to the API itself, so the browser sees one address.
  async rewrites() {
    return apiOrigin ? [{ source: "/api/:path*", destination: `${apiOrigin}/api/:path*` }] : [];
  },
};

export default config;
