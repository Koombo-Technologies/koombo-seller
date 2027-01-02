const path = require('node:path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    // Anchor Turbopack to this app even when the monorepo has other lockfiles.
    root: path.resolve(__dirname),
  },
  env: {
    // Vercel's commit SHA changes per deployment and is exposed only as a public cache version.
    NEXT_PUBLIC_PWA_BUILD_VERSION: process.env.VERCEL_GIT_COMMIT_SHA || process.env.NEXT_PUBLIC_PWA_BUILD_VERSION || 'local',
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }],
      },
    ];
  },
  async redirects() {
    return [
      { source: '/lister/setup', destination: '/seller/setup', permanent: true },
      { source: '/lister/create-listing', destination: '/seller/create-listing', permanent: true },
      { source: '/lister', destination: '/seller', permanent: true },
      { source: '/sellers/:sellerId', destination: '/seller/dashboard/:sellerId', permanent: false },
    ];
  },
}

module.exports = nextConfig