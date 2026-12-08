import type { MetadataRoute } from 'next';
export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.SITE_URL;
  return base ? ['', '/arena', '/arena/library'].map(path => ({url:new URL(path,base).href})) : [];
}
