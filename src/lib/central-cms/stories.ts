/**
 * Central CMS articles as Gulf SaaS Review news stories.
 *
 * Server code only. When CENTRAL_CMS_URL is set, the public news pages show the articles the
 * Central CMS has published for this site alongside the site's own stories (content/news.json).
 * The admin never sees them: it reads and writes content/news.json directly.
 *
 * No "@/" or framework imports, so `node --test` can load this file (see tests/cms.test.mjs).
 */
import { createCmsClient, type CmsArticle, type CmsBlock, type CmsClientOptions } from "./cms-client.ts";
import type { GccCountryCode, NewsArticle } from "../../types/index.ts";

/** This website's slug in the Central CMS. */
export const CMS_SITE = "gulf-saas-review";

/** A Central CMS article in the site's story shape. `cms` marks it and carries what only it has. */
export type CmsNewsStory = NewsArticle & {
  status: "published";
  updatedAt: string;
  cms: {
    blocks: CmsBlock[];
    source: CmsArticle["source"];
    seoTitle: string;
    metaDescription: string;
  };
};

export function isCmsStory(story: NewsArticle | null | undefined): story is CmsNewsStory {
  return Boolean(story && "cms" in story && (story as { cms?: unknown }).cms);
}

// ---------------------------------------------------------------------------------------------
// Sections, countries, images

/** CMS category slug → the nearest of the site's six news sections. */
const SECTION_BY_CATEGORY: Record<string, string> = {
  "enterprise-software": "saas-cloud",
  "funding-deals": "fintech",
  "product-launches": "ai-innovation",
};
const DEFAULT_SECTION = "saas-cloud";

/** Long section names stored on stories (the same as the admin's categoryLabels). */
const SECTION_NAME: Record<string, string> = {
  "ai-innovation": "AI & Innovation",
  "saas-cloud": "SaaS & Cloud",
  fintech: "FinTech",
};

/** CMS articles rarely have a picture, and next/image allows no remote hosts: use a bundled photo per section. */
const SECTION_IMAGE: Record<string, string> = {
  "ai-innovation": "/articles/ai-gulf.jpg",
  "saas-cloud": "/articles/sovereign-datacenter.jpg",
  fintech: "/articles/qatar-fintech.jpg",
};

export function sectionFor(categorySlug: string | undefined): string {
  return (categorySlug && SECTION_BY_CATEGORY[categorySlug]) || DEFAULT_SECTION;
}

const COUNTRIES: { code: GccCountryCode; name: string; words: RegExp }[] = [
  { code: "saudi-arabia", name: "Saudi Arabia", words: /\b(saudi|saudis|ksa|riyadh|jeddah|dammam|neom)\b/i },
  { code: "uae", name: "United Arab Emirates", words: /\b(uae|emirati|emirates|dubai|abu dhabi|sharjah)\b/i },
  { code: "qatar", name: "Qatar", words: /\b(qatar|qatari|doha)\b/i },
  { code: "kuwait", name: "Kuwait", words: /\b(kuwait|kuwaiti)\b/i },
  { code: "bahrain", name: "Bahrain", words: /\b(bahrain|bahraini|manama)\b/i },
  { code: "oman", name: "Oman", words: /\b(oman|omani|muscat)\b/i },
];
const REGION = { country: "GCC Regional", countryCode: "gcc" as const };

/** The one GCC country the title or tags name; a region-wide story when they name none or several. */
function countryOf(article: CmsArticle): { country: string; countryCode: GccCountryCode | "gcc" } {
  const text = [article.title, ...article.tags].join(" · ");
  const named = COUNTRIES.filter((c) => c.words.test(text));
  return named.length === 1 ? { country: named[0].name, countryCode: named[0].code } : REGION;
}

/** "December 11, 2026", the format of the site's own stories. */
function longDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

// ---------------------------------------------------------------------------------------------
// Mapping and merging

export function toNewsStory(article: CmsArticle): CmsNewsStory {
  const categorySlug = sectionFor(article.category?.slug);
  const image = SECTION_IMAGE[categorySlug] ?? SECTION_IMAGE[DEFAULT_SECTION];
  return {
    id: `cms-${article.id}`,
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt,
    category: SECTION_NAME[categorySlug] ?? categorySlug,
    categorySlug,
    ...countryOf(article),
    readTime: `${article.readMinutes} min read`,
    publishedDate: longDate(article.publishedAt),
    isoDate: article.publishedAt,
    // The byline is the CMS's author text; the avatar is a neutral photo, not a person.
    author: { name: article.author, role: "News desk", avatar: image },
    image,
    featuredImage: image,
    tags: article.tags,
    status: "published",
    updatedAt: article.updatedAt ?? article.publishedAt,
    cms: {
      blocks: article.blocks,
      source: article.source,
      seoTitle: article.seoTitle,
      metaDescription: article.metaDescription,
    },
  };
}

type Dated = { id: string; slug: string; isoDate?: string; publishedDate: string };
const timeOf = (s: Dated) => new Date(s.isoDate ?? s.publishedDate).getTime();

/**
 * The site's stories plus the CMS stories, newest first. A CMS story whose slug matches one of the
 * site's stories (by slug or id, as /news/[slug] looks them up) is dropped: the site's own wins.
 */
export function mergeStories<T extends Dated>(own: T[], cms: T[]): T[] {
  if (cms.length === 0) return own;
  const taken = new Set(own.flatMap((s) => [s.slug, s.id]));
  return [...own, ...cms.filter((s) => !taken.has(s.slug))].sort((a, b) => timeOf(b) - timeOf(a));
}

// ---------------------------------------------------------------------------------------------
// Reading the CMS

export type CmsNewsOptions = Omit<CmsClientOptions, "site" | "fetchInit">;

export function createCmsNews(options: CmsNewsOptions) {
  const log = options.log ?? ((message: string) => console.warn(message));
  const client = createCmsClient({ ...options, site: CMS_SITE, fetchInit: { next: { revalidate: 60 } } });

  const map = <T>(load: () => T, fallback: T): T => {
    try {
      return load();
    } catch (err) {
      log(`Central CMS: could not map an article: ${err instanceof Error ? err.message : String(err)}`);
      return fallback;
    }
  };

  return {
    enabled: client.enabled,
    /** Published CMS stories, newest first; [] when the CMS is off or unreachable. Never throws. */
    async listStories(): Promise<CmsNewsStory[]> {
      const articles = await client.listArticles();
      return map(() => articles.map(toNewsStory), []);
    },
    /** One published CMS story, or null. Never throws. */
    async getStory(slug: string): Promise<CmsNewsStory | null> {
      const article = await client.getArticle(slug);
      return article ? map(() => toNewsStory(article), null) : null;
    },
  };
}

let shared: ReturnType<typeof createCmsNews> | undefined;
function sharedCms() {
  shared ??= createCmsNews({ baseUrl: process.env.CENTRAL_CMS_URL });
  return shared;
}

export const getCmsStories = () => sharedCms().listStories();
export const getCmsStory = (slug: string) => sharedCms().getStory(slug);
