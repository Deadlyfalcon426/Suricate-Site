import dashboard from '../../../.suricate-generated/dashboard.js';

// The parent staff middleware authorizes every request before this handler runs.
export const onRequestGet: PagesFunction = () => new Response(dashboard, {
    headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'private, no-store',
        'X-Robots-Tag': 'noindex, nofollow'
    }
});
