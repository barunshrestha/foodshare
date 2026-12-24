import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Foundation stays on the standard App Router render path.
  // Later tasks can opt into cache components once data fetching exists.
  experimental: {
    serverActions: {
      // License uploads are capped at 10 MB, plus multipart overhead.
      bodySizeLimit: "12mb",
    },
  },
  async redirects() {
    return [
      {
        source: "/kitchen",
        destination: "/profile/kitchen",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
