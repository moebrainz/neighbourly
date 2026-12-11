// Public base URL of the site, used for the sitemap and link previews.
// Set NEXT_PUBLIC_SITE_URL once you have a custom domain; on Vercel it falls
// back to the project's production URL.
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/$/, "");
