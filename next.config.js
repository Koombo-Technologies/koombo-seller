/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
  outputFileTracingRoot: require('path').resolve(__dirname, '../..'),
  turbopack: {
    root: require('path').resolve(__dirname, '../..'),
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