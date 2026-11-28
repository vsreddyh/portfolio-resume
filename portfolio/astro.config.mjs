import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';

// GitHub Pages project site: https://vsreddyh.github.io/portfolio-resume/
// If you rename the repo, update `base` to match: '/<REPO-NAME>/'
// For a user site (vsreddyh.github.io repo), use base: '/'.
// Deploy previews retired Nov 2026 (preview-pages.yml and the
// vsreddyh/portfolio-previews repo removed). SITE_BASE override kept
// for one-off local builds; production uses the default below.
// `||` (not `??`) so an explicitly empty SITE_BASE also falls back.
const previewBase = process.env.SITE_BASE || '/portfolio-resume/';
export default defineConfig({
  site: 'https://vsreddyh.github.io',
  base: previewBase,
  integrations: [mdx()],
  vite: {
    plugins: [tailwindcss()],
  },
});
