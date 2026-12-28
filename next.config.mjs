/** @type {import('next').NextConfig} */

// Private, signed-in and API paths tell search engines not to index them,
// on top of robots.txt and per-page noindex.
const NOINDEX_PATHS = ['/ops/:path*', '/api/:path*', '/auth/:path*', '/r/:path*', '/dashboard', '/submit', '/assessment/:path*'];

// Security headers for every page. The CSP only covers framing, plugins, base and form
// targets, so it can't break Next's own inline scripts.
const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
];

const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/:path*', headers: SECURITY_HEADERS },
      ...NOINDEX_PATHS.map((source) => ({
        source,
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      })),
    ];
  },
  async redirects() {
    // The public leaderboard is retired; old links go to the attack library.
    return [{ source: '/leaderboard', destination: '/attacks', permanent: true }];
  },
};

export default nextConfig;
