import { createMfWorker } from '@mf/core/worker';
import { SITE } from './config/site';
import { SITE_MCP_QUERIES, SITE_MCP_TOOLS } from './lib/mcp-tools';

export default createMfWorker({
  site: SITE,
  mcpTools: SITE_MCP_TOOLS,
  mcpQueries: SITE_MCP_QUERIES,
  customFetch: async (request) => {
    const url = new URL(request.url);
    // Support legacy path-style /api/go/<partner>?pos=... by forwarding to canonical /api/go?p=<partner>&pos=...
    if (url.pathname.startsWith('/api/go/') && (request.method === 'GET' || request.method === 'HEAD')) {
      const slug = url.pathname
        .slice('/api/go/'.length)
        .replace(/\/+$/, '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '');
      if (slug) {
        const dest = new URL('/api/go', url.origin);
        dest.searchParams.set('p', slug);
        for (const [k, v] of url.searchParams.entries()) {
          if (k !== 'p' && k !== 'partner') dest.searchParams.set(k, v);
        }
        return Response.redirect(dest.toString(), 307);
      }
    }
    return null;
  },
});
