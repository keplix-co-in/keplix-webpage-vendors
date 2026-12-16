import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const MAIN = "https://keplix.co.in"; // main KEPLIX website (keplix-website SITE_URL)

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Legal pages live on the main website. Old links here keep working.
  async redirects() {
    return [
      { source: "/terms", destination: `${MAIN}/terms`, permanent: true },
      { source: "/privacy", destination: `${MAIN}/privacy-policy`, permanent: true },
      { source: "/pricing", destination: MAIN, permanent: true },
    ];
  },
};

export default withSentryConfig(nextConfig, { org: "keplix", project: "keplix-web", silent: !process.env.CI, telemetry: false });
