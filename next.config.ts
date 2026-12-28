import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La pastille de développement recouvrait les commandes ; les erreurs restent affichées.
  devIndicators: false,
  cacheComponents: true,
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
