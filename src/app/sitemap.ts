import type { MetadataRoute } from 'next';
import { absoluteUrl, isIndexable, PUBLIC_ROUTES } from '@/lib/site';
export default function sitemap(): MetadataRoute.Sitemap {
    if (!isIndexable())
        return [];
    const now = new Date();
    return PUBLIC_ROUTES.map(route => ({
        url: absoluteUrl(route),
        lastModified: now,
        changeFrequency: route === '/' ? ('monthly' as const) : ('yearly' as const),
        priority: route === '/' ? 1 : 0.5,
    }));
}
