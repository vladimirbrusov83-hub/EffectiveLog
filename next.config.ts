import type { NextConfig } from "next";

/* A plain static site: `next build` writes out/, and any static host serves it.
   There is no server — the database runs in the browser (lib/pg.ts).
   trailingSlash gives every page its own folder (out/log/index.html), which is
   what the service worker maps addresses onto when the phone is offline.

   Built with webpack, not Turbopack: Turbopack's bundle of PGlite fails at
   startup with "instantiateWasm is not a function" (PGlite 0.5.8, Next 15.5). */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  outputFileTracingRoot: __dirname,
};

export default nextConfig;
