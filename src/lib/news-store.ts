/**
 * Server-only news store backed by content/news.json.
 * Import this ONLY from Server Components, Server Actions and Route Handlers.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import type { NewsArticle } from "@/types";
import { fetchCentralArticle, fetchCentralArticles, mergeBySlug, type CentralArticle } from "./central-cms";

export type StoryStatus = "published" | "draft";
export type StoredStory = NewsArticle & { status: StoryStatus; updatedAt: string };

const CONTENT_DIR = path.join(process.cwd(), "content");
const NEWS_FILE = path.join(CONTENT_DIR, "news.json");
export const UPLOAD_DIR = path.join(CONTENT_DIR, "uploads");

export async function readStories(): Promise<StoredStory[]> {
  try {
    const raw = await fs.readFile(NEWS_FILE, "utf8");
    return JSON.parse(raw) as StoredStory[];
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
}

// Serialise writes so two saves can't interleave; write to a temp file then rename (atomic on the same disk).
let writeQueue: Promise<unknown> = Promise.resolve();
export function writeStories(stories: StoredStory[]): Promise<void> {
  const job = writeQueue.then(async () => {
    await fs.mkdir(CONTENT_DIR, { recursive: true });
    const tmp = `${NEWS_FILE}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(stories, null, 2) + "\n", "utf8");
    await fs.rename(tmp, NEWS_FILE);
  });
  writeQueue = job.catch(() => undefined);
  return job;
}

const toTime = (s: { isoDate?: string; publishedDate: string }) => new Date(s.isoDate ?? s.publishedDate).getTime();
export const byNewest = (a: StoredStory, b: StoredStory) => toTime(b) - toTime(a);

/** Published stories from content/news.json only (no Central CMS content). */
export async function getLocalPublishedStories(): Promise<StoredStory[]> {
  return (await readStories()).filter((s) => s.status === "published").sort(byNewest);
}

// --- Central CMS (optional; off unless CENTRAL_CMS_API_URL is set) -----------------------------
// Approved, published, unexpired Gulf SaaS Review articles from the central platform are merged
// after the local stories. Local stories win on a slug clash; API failures fall back to local only.
const CENTRAL_SECTIONS = new Set(["ai-innovation", "saas-cloud", "fintech", "digital-transformation", "vision-strategy", "cybersecurity"]);
const CENTRAL_FALLBACK_IMAGE = "/articles/enterprise-saas-platform.jpg"; // local: next/image has no remote hosts configured
const CENTRAL_AVATAR = "/authors/omar.jpg";

function fromCentral(a: CentralArticle): StoredStory {
  const words = a.paragraphs.join(" ").split(/\s+/).filter(Boolean).length;
  const published = new Date(a.publishedAt);
  const sectionSlug = a.category && CENTRAL_SECTIONS.has(a.category.slug) ? a.category.slug : "saas-cloud";
  return {
    id: `central-${a.id}`,
    slug: a.slug,
    title: a.title,
    excerpt: a.excerpt ?? a.paragraphs[0] ?? "",
    category: a.category?.name ?? "SaaS & Cloud",
    categorySlug: sectionSlug,
    readTime: `${Math.max(1, Math.round(words / 200))} min read`,
    publishedDate: published.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }),
    isoDate: a.publishedAt,
    author: { name: a.author ?? "Gulf SaaS Review Desk", role: "Staff", avatar: CENTRAL_AVATAR },
    image: CENTRAL_FALLBACK_IMAGE,
    featuredImage: CENTRAL_FALLBACK_IMAGE,
    imageCaption: a.imageAlt ?? undefined,
    content: a.paragraphs,
    country: "GCC",
    countryCode: "gcc",
    tags: a.tags.map((t) => t.name),
    status: "published",
    updatedAt: a.updatedAt ?? a.publishedAt,
  };
}

export async function getPublishedStories(): Promise<StoredStory[]> {
  const [local, central] = await Promise.all([getLocalPublishedStories(), fetchCentralArticles()]);
  return mergeBySlug(local, central.map(fromCentral)).sort(byNewest);
}

/** Everything the public pages need, computed from published stories only. */
export async function getNewsFeed() {
  const latestNews = await getPublishedStories();
  const leadStory = latestNews.find((s) => s.isHeroFeatured) ?? latestNews[0];
  const ranked = latestNews
    .filter((s) => s.isTrending)
    .sort((a, b) => (a.trendingRank ?? 99) - (b.trendingRank ?? 99));
  const mostRead = (ranked.length > 0 ? ranked : latestNews).slice(0, 5);
  return { latestNews, leadStory, mostRead };
}

export async function getStoryBySlug(slug: string): Promise<StoredStory | undefined> {
  const local = (await readStories()).find((s) => s.slug === slug || s.id === slug);
  if (local) return local;
  const central = await fetchCentralArticle(slug);
  return central ? fromCentral(central) : undefined;
}
