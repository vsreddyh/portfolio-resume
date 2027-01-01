# Portfolio (Astro, GitHub Pages)

Single-page site (`/`) + one page per project (`/projects/[slug]`).

## Dev

```bash
npm ci
cp ../resume/Main_Resume.pdf public/resume.pdf   # Main resume is the only resume artifact used
npm run dev
```

## Resume wiring

- Source of truth: `resume/Main_Resume.pdf` (lives in `resume/` root, not `resume/exports/`).
- The deploy workflow copies it to `portfolio/public/resume.pdf` before every build, so the site always serves the current Main resume at `/resume.pdf`.
- `public/resume.pdf` is gitignored locally (it's a build artifact copy); CI regenerates it.

## Blogs

Posts are authored as one MDX file per post in `src/content/blogs/`. Each file needs frontmatter
with `title` (string), `date` (ISO date), `category` (`'project'`, `'engineering'`, or `'daily'`),
and `summary` (string). The body is written directly as HTML tags (`<p>`, `<h2>`, `<ul>`, …). The
file name becomes the post slug and URL (`/blogs/<slug>/`). The four filter pills on the index are
"All", "Project blogs", "Engineering", and "Daily blogs".

Authoring one new post: create the single `.mdx` file above, then add that post's URL
(`/blogs/<slug>/`) to `public/sitemap.xml` so the sitemap stays in sync. No other files need
editing.

## Deploy

Push to `main` → `.github/workflows/deploy-portfolio.yml` builds `portfolio/` and deploys `dist/` to Pages.
If you rename the repo, update `base` in `astro.config.mjs`.
