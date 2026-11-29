import type { NextConfig } from 'next';

const apiUrl = process.env.API_URL ?? 'http://localhost:3000';

const nextConfig: NextConfig = {
  agentRules: false,
  // The browser calls /api on the web app's own address, and Next.js passes
  // the request on to the API. The page and the API share one origin, so the
  // API needs no CORS setup.
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiUrl}/api/:path*` }];
  },
};

export default nextConfig;
