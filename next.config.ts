import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  cacheComponents: true,
  async redirects() {
    return [
      { source: "/go", destination: "/python", permanent: true },
      // The public Striver pages were removed; send old links and search results to the DSA hub.
      { source: "/striver-sheet", destination: "/dsa", permanent: true },
      { source: "/striver-sheet/:slug", destination: "/dsa", permanent: true },
    ];
  },
};

export default nextConfig;
