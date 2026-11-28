import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';

// GitHub Pages project site: https://vsreddyh.github.io/portfolio-resume/
// If you rename the repo, update `base` to match: '/<REPO-NAME>/'
// For a user site (vsreddyh.github.io repo), use base: '/'.
// Deploy previews retired Nov 2026 (preview-pages.yml removed; the
// vsreddyh/portfolio-previews repo is to be removed). SITE_BASE override
// kept for one-off local builds; production uses the default below.
// `||` (not `??`) so an explicitly empty SITE_BASE also falls back.
const siteBase = process.env.SITE_BASE || '/portfolio-resume/';
export default defineConfig({
  site: 'https://vsreddyh.github.io',
  base: siteBase,
  integrations: [mdx()],
  vite: {
    plugins: [tailwindcss()],
  },
});
