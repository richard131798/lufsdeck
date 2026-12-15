import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: process.env.SITE_URL || 'https://lufsdeck.com',
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    sitemap({
      // Exclude admin, 404, and utility stub routes from sitemap-0.xml
      filter: (page) =>
        !page.includes('/admin') &&
        !page.includes('/404') &&
        !page.includes('/editor') &&
        !page.includes('/m-upload') &&
        !page.includes('/q/') &&
        !page.includes('/proof'),
      serialize(item) {
        item.lastmod = new Date().toISOString();
        return item;
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
