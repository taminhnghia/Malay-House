# MALAY HOUSE — Performance & Optimization Report

All figures below were measured directly from `dist/` and `public/images/` in this workspace. No Lighthouse field scores or external CDN timings are fabricated.

## 1. JavaScript & CSS Bundle Sizes

| Asset | Raw | Gzip | Notes |
| --- | ---: | ---: | --- |
| Public initial JS (`index-*.js`) | 334,653 B | **106.2 KB** | Includes Cinematic Hero 2.0, Dynamic Signature Showcase, Gallery Lightbox, and 6-language copy (target: `<= 250 KB` gzip) |
| Public CSS (`index-*.css`) | 52,427 B | **10.0 KB** | Tailwind CSS v4 + lightweight GPU motion keyframes |
| Lazy Admin OS (`AdminShell-*.js`) | 546,713 B | **145.0 KB** | Contains Recharts & management modules; never loaded on `/` |

## 2. Responsive Image Optimization (`public/images/*.webp`)

Original generated source photographs totaled **5.2 MB** across 6 JPG files (`hero_malay_house_*.jpg` was **956 KB**).

| Variant | Total (6 images) | Hero size | Savings vs. Original Hero |
| --- | ---: | ---: | ---: |
| Optimized progressive JPG (`src/assets/images/`) | 1.2 MB | 226 KB | -76.4% |
| Responsive WebP `1280w` | 769 KB | **143 KB** | **-85.0%** |
| Responsive WebP `960w` | 489 KB | **83 KB** | **-91.3%** |
| Responsive WebP `640w` | 248 KB | **39 KB** | **-95.9%** |

`HeritageImage` automatically serves `<picture>` with WebP `srcSet`/`sizes` and progressive JPG fallback; `index.html` preloads only the responsive hero WebP matching the viewport (`imagesrcset` + `imagesizes`).

## 3. Public API Performance & Privacy

- `GET /api/bootstrap` now returns `Cache-Control: public, max-age=30, stale-while-revalidate=60` and strips internal unit `cost` values (`PUBLIC_NONZERO_COST_ITEMS: 0`).
- Secondary hero slides and all below-the-fold gallery/menu imagery load lazily after initial paint.
- All animations respect `prefers-reduced-motion: reduce`.

## 4. Remaining External Verification

Running Lighthouse against the live Vercel URL (`https://malay-house.vercel.app/`) requires pushing this updated build to `https://github.com/taminhnghia/Malay-House.git` and triggering a Vercel deployment.
