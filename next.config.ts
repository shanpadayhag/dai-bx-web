import type { NextConfig } from 'next';
import packageManifest from './package.json' with { type: 'json' };
import { buildSecurityHeaders } from './src/core/security/security-headers';

const isDevelopment = process.env.NODE_ENV === 'development';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: true,
  env: { APP_VERSION: packageManifest.version },
  headers: async () => [
    { source: '/:path*', headers: buildSecurityHeaders(isDevelopment) },
    { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
  ],
};

export default nextConfig;
