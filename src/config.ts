/**
 * Everything that might change, in one place.
 * Contact details and links on the page all come from here.
 */
export const site = {
  name: 'Rebecca Ann Coat Foundation',
  title: 'Rebecca Ann Coat Foundation | Coats for our neighbors in Denver',
  description:
    'We collect coats and hand them to people experiencing homelessness, primarily in Downtown Denver. Donate through GoFundMe or call (720) 377-8797 to give a coat.',
  founder: 'Emily Demmon',

  donateUrl: 'https://gofund.me/997d41395',

  phone: { display: '(720) 377-8797', href: 'tel:+17203778797' },

  address: { street: '7400 Indiana Street', city: 'Arvada', region: 'CO' },
} as const;

/**
 * The public address of the site, used for the canonical link, the sharing
 * image and the sitemap. Once there is a domain, set SITE_URL in Vercel (or
 * put the address here). Until then, Vercel's own production address is used.
 */
export function siteUrl(): string {
  const env = process.env;
  if (env.SITE_URL) return env.SITE_URL;
  if (env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return 'http://localhost:4321';
}
