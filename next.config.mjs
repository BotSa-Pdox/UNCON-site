const dev = process.env.NODE_ENV !== 'production'
// Content-Security-Policy: scripts only from this site (plus Vercel analytics), no plugins, no framing by other sites.
const csp = [
  "default-src 'self'", `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''} https://va.vercel-scripts.com`, "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:", "font-src 'self' data:", `connect-src 'self' https://vitals.vercel-insights.com https://va.vercel-scripts.com${dev ? ' ws:' : ''}`,
  'frame-src https://www.youtube-nocookie.com https://player.vimeo.com', "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'self'",
].join('; ')
const noStore = [{ key: 'Cache-Control', value: 'no-store, max-age=0' }, { key: 'X-Frame-Options', value: 'DENY' }, { key: 'Content-Security-Policy', value: csp.replace("frame-ancestors 'self'", "frame-ancestors 'none'") }, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }]

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: { formats: ['image/avif', 'image/webp'], minimumCacheTTL: 31536000 },
  async redirects() {
    return [{ source: '/initiatives', destination: '/projects', permanent: true }]
  },
  async headers() {
    return [{ source: '/(.*)', headers: [
      { key: 'Content-Security-Policy', value: csp },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ...(process.env.NODE_ENV === 'production' ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000' }] : []),
    ] }, { source: '/admin/:path*', headers: noStore }, { source: '/api/admin/:path*', headers: noStore }, { source: '/api/auth/:path*', headers: noStore }]
  },
}

export default nextConfig
