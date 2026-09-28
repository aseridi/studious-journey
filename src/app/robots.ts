import type { MetadataRoute } from 'next';
import { siteUrl, isIndexable, DISALLOWED } from '@/lib/site';
export default function robots(): MetadataRoute.Robots {
    if (!isIndexable()) {
        return { rules: [{ userAgent: '*', disallow: '/' }] };
    }
    return {
        rules: [{ userAgent: '*', allow: '/', disallow: [...DISALLOWED] }],
        sitemap: `${siteUrl()}/sitemap.xml`,
        host: siteUrl(),
    };
}
