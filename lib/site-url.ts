export function siteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL || process.env.BETTER_AUTH_URL
  if (explicit) return explicit.replace(/\/$/, '')
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  return 'http://localhost:3000'
}

export const donateUrl = process.env.NEXT_PUBLIC_DONATE_URL || '/contact?interest=support'
export const volunteerUrl = 'https://docs.google.com/forms/d/e/1FAIpQLSdXjGVUXFAmSohTmr7fj9z7Cm7XykgcVlHd8SuD53UNsXjvfQ/viewform'
