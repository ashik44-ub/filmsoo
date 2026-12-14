# MoviePeak — movie/series portal with full admin CMS

Original Next.js implementation modelled on the layout/features of a
DooPlay-style movie download site (dark poster grids, trending rail, genre
menu, watch-online + per-quality download table). All code and demo content
are original.

## Run locally
```bash
npm install
cp .env.example .env.local   # fill values
npm run dev
```
Without `MONGODB_URI` the site runs in **demo mode** (in-memory demo data;
admin edits reset on restart). With MongoDB set, everything persists.
Set `SEED_DEMO=1` once to seed demo categories/pages/movies into an empty DB.

## Admin
- URL: `/admin` (login at `/admin/login`)
- Credentials from env: `ADMIN_EMAIL` / `ADMIN_PASSWORD` — change them!
- Manage: movies & series (poster, quality badge, categories, trailer,
  watch embed, download links by quality, trending/featured, draft/publish),
  categories/genres, static pages (About/DMCA/Contact),
  site name/logo/footer/social links, **Adsterra ad codes** (popunder,
  social bar, header/home/detail/footer banners), **SEO** title/description,
  Google Search Console verification, analytics code.
- Sitemap: `/sitemap.xml`, robots: `/robots.txt` (automatic).

## Deploy env vars (Vercel)
`MONGODB_URI`, `MONGODB_DB`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `JWT_SECRET`,
`NEXT_PUBLIC_SITE_URL` (your final domain), optional `SEED_DEMO=1` first deploy.
