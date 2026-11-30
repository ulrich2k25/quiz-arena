import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const apiUrl =
  process.env.NEXT_PUBLIC_API_URL?.trim();

const productionDeployment =
  process.env.PRODUCTION_DEPLOYMENT === 'true';

const enforceCsp =
  process.env.CSP_ENFORCE === 'true';

if (productionDeployment) {
  if (!apiUrl || new URL(apiUrl).protocol !== 'https:') {
    throw new Error('PRODUCTION_API_HTTPS_REQUIRED');
  }
}

const connectSources = ["'self'"];

if (apiUrl) {
  const url = new URL(apiUrl);

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('INVALID_PUBLIC_API_URL');
  }

  connectSources.push(url.origin);

  const socketUrl = new URL(url.origin);

  socketUrl.protocol =
    url.protocol === 'https:' ? 'wss:' : 'ws:';

  connectSources.push(socketUrl.origin);

} else {
  // Local development and LAN testing only.
  connectSources.push(
    'http://*:3001',
    'ws://*:3001',
  );
}

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self' blob: data:",
  `connect-src ${connectSources.join(' ')}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const nextConfig: NextConfig = {
  allowedDevOrigins: ['192.168.178.50'],

  poweredByHeader: false,

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: enforceCsp
              ? 'Content-Security-Policy'
              : 'Content-Security-Policy-Report-Only',
            value: contentSecurityPolicy,
          },

          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },

  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default withNextIntl(nextConfig);
