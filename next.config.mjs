/** @type {import('next').NextConfig} */

// Private, signed-in and API paths tell search engines not to index them,
// on top of robots.txt and per-page noindex.
const NOINDEX_PATHS = ['/ops/:path*', '/api/:path*', '/auth/:path*', '/r/:path*', '/dashboard', '/submit', '/assessment/:path*'];

const nextConfig = {
  async headers() {
    return NOINDEX_PATHS.map((source) => ({
      source,
      headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
    }));
  },
};

export default nextConfig;
