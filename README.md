# Gulf_Saas_Review

Middle East Software & SaaS Intelligence Platform — Independent reviews, Saudi Arabia ZATCA Phase 2 E-Invoicing certification, UAE Corporate Tax (9%), WPS payroll compliance, and localized bilingual comparisons.

## Tech Stack
- **Framework**: Next.js 15 (App Router)
- **Styling**: Tailwind CSS v4
- **Icons**: Lucide React
- **Theme**: Forest (`#064734`), Leaf (`#E0FFC2`), and Cream (`#FFF8EF`)

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Central CMS articles

Set `CENTRAL_CMS_URL` (see `.env.example`), for example `CENTRAL_CMS_URL=https://cms.example.com`, to show the articles the Central CMS has published for this site (CMS slug `gulf-saas-review`) alongside the site's own stories:

- **Where to set it:** in production, in the site's Coolify environment variables (the application's Environment Variables page, as a runtime variable), then redeploy. Locally, put it in `.env.local`.
- They appear, newest first, on the home page and in `/news`, each has a page at `/news/<slug>` with this site's canonical URL and the same SEO metadata and JSON-LD as the site's own stories, and they are listed in `sitemap.xml`. When a slug exists in both places, the site's own story wins.
- They never appear in `/admin` and are never written to `content/news.json`.
- The variable is server-only. Unset, the site shows only its own stories. If the CMS is slow or down, pages wait at most about 3 seconds and fall back to the last good result, or to the site's own stories.
- CMS categories map to news sections: Enterprise Software → Cloud & SaaS, Funding & Deals → FinTech, Product Launches → AI; anything else → Cloud & SaaS. A story is filed under a GCC country when its title or tags name exactly one, otherwise under GCC-wide. CMS articles use a bundled section photo, not a remote image.

The code is in `src/lib/central-cms/` (`cms-client.ts` is copied unchanged from the Central CMS repo). Run its tests with `npm test`.

## Key Features
- **SaaS Directory Index**: Single-line audit table for 50+ GCC business tools.
- **ZATCA & UAE Tax Checkers**: Verified status for Phase 2 cryptographic e-invoicing and corporate tax readiness.
- **Head-to-Head Comparisons**: Side-by-side matrices comparing implementation cost, Arabic RTL, and compliance.
- **Software Categories**: Dedicated directories for ERP, Accounting, CRM, HR & Payroll, Support, and E-commerce.
- **Software Search**: Live masthead software lookup with quick category filters.
