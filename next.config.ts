import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  async redirects() {
    // Old name of the Dose Advisor page; the query string (e.g. ?point=) is kept.
    // Old pages folded into the single Dose Advisor workflow; the query string (e.g. ?point=) is kept.
    return [
      { source: "/dose-check", destination: "/dose-advisor", permanent: false },
      { source: "/sweet-spot", destination: "/dose-advisor", permanent: false },
      { source: "/step-down", destination: "/dose-advisor", permanent: false },
      { source: "/lab-reader", destination: "/", permanent: false },
      { source: "/vendors", destination: "/cost", permanent: false },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
