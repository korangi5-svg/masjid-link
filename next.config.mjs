/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ['mespeak'],
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async headers() {
    // Client-side navigation keeps the original document’s permissions policy.
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: `base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'; script-src 'self' ${process.env.NODE_ENV === 'development' ? "'unsafe-eval'" : ""} 'unsafe-inline' https://va.vercel-scripts.com https://vercel.live https://www.google.com https://www.gstatic.com https://challenges.cloudflare.com blob:` },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=(self), usb=(), serial=(), hid=(), display-capture=()' },
        ],
      },
      ...['api', 'account', 'dashboard', 'notifications', 'login', 'signup', 'forgot-password', 'reset-password', 'onboarding'].map(segment => ({
        source: '/' + segment + '/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      })),
    ]
  },
}

export default nextConfig
