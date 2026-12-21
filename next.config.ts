import type { NextConfig } from "next";
import aliases from "./src/data/company-aliases.json";

const nextConfig: NextConfig = {
  reactCompiler: true,
  cacheComponents: true,
  async redirects() {
    return [
      { source: "/go", destination: "/python", permanent: true },
      // The public Striver pages were removed; send old links and search results to the DSA hub.
      { source: "/striver-sheet", destination: "/dsa", permanent: true },
      { source: "/striver-sheet/:slug", destination: "/dsa", permanent: true },
      // Companies that went by two names (Snap / Snapchat) share one page; the old slug sends visitors and search results there.
      ...Object.entries(aliases.aliases).map(([from, to]) => ({
        source: `/dsa/companies/${from}`,
        destination: `/dsa/companies/${to}`,
        permanent: true,
      })),
    ];
  },
};

export default nextConfig;
