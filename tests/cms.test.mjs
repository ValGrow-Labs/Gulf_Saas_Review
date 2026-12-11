// Tests for the Central CMS adapter (src/lib/central-cms/stories.ts).
// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CMS_SITE,
  createCmsNews,
  getCmsStories,
  getCmsStory,
  isCmsStory,
  mergeStories,
  sectionFor,
  toNewsStory,
} from "../src/lib/central-cms/stories.ts";

/** A CmsArticle as the client returns it. */
function article(overrides = {}) {
  return {
    id: "610eaa50-30ab-4ce1-9557-f4f342c988cb",
    slug: "webengage-unveils-black-at-dubai-event",
    title: "WebEngage unveils Black, an AI marketing agent, at Dubai event",
    excerpt: "WebEngage has launched Black, an AI marketing agent.",
    blocks: [
      { type: "p", inlines: [{ text: "Marketing technology company WebEngage has introduced Black." }] },
      { type: "h2", inlines: [{ text: "Why it matters" }] },
      { type: "ul", items: [[{ text: "One" }], [{ text: "Two", bold: true }]] },
      { type: "p", inlines: [{ text: "Source: " }, { text: "TahawulTech", href: "https://example.com/story" }] },
    ],
    author: "Gulf SaaS Review Staff",
    publishedAt: "2026-12-11T13:48:31.178Z",
    updatedAt: "2026-12-11T14:00:00.000Z",
    category: { slug: "product-launches", name: "Product Launches" },
    tags: ["AI", "Marketing"],
    imageUrl: null,
    imageAlt: null,
    seoTitle: "WebEngage Launches Black AI Marketing Agent in Dubai",
    metaDescription: "WebEngage unveiled Black at EngageMint Dubai 2026.",
    readMinutes: 3,
    source: { name: "TahawulTech", url: "https://example.com/story" },
    ...overrides,
  };
}

/** A local stored story, shaped like content/news.json. */
function local(slug, isoDate, overrides = {}) {
  return {
    id: `local-${slug}`,
    slug,
    title: slug,
    excerpt: "",
    category: "SaaS & Cloud",
    categorySlug: "saas-cloud",
    country: "Qatar",
    countryCode: "qatar",
    readTime: "4 min read",
    publishedDate: isoDate,
    isoDate,
    author: { name: "Noor", role: "Reporter", avatar: "/authors/leila.jpg" },
    image: "/articles/gcc-erp.jpg",
    featuredImage: "/articles/gcc-erp.jpg",
    tags: [],
    status: "published",
    updatedAt: isoDate,
    ...overrides,
  };
}

/** The CMS public API row for an article. */
function apiRow(overrides = {}) {
  return {
    id: "766b8688-70bc-46f7-8878-f7a12c2075b3",
    slug: "tenable-showcases-exposure-management-at-gitex",
    title: "Tenable showcases exposure management tools at GITEX",
    excerpt: "Tenable used GITEX Global 2026 to present its platform.",
    content: "<p>Exposure management company <strong>Tenable</strong> exhibited.</p><script>alert(1)</script>",
    featured_image: null,
    image_alt: null,
    author: "Gulf SaaS Review Staff",
    seo_title: "Tenable at GITEX 2026",
    meta_description: "Tenable presented Tenable One at GITEX.",
    canonical_url: "https://gulfsaasreview.com/articles/tenable-showcases-exposure-management-at-gitex",
    published_at: "2026-12-11T12:19:34.791021+00:00",
    updated_at: "2026-12-11T12:16:10.665096+00:00",
    category: { id: "x", name: "Enterprise Software", slug: "enterprise-software" },
    tags: [{ name: "Security" }],
    ...overrides,
  };
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

// ------------------------------------------------------------------------------------ mapping

test("maps a CMS article to the site's story shape", () => {
  const story = toNewsStory(article());
  assert.equal(story.id, "cms-610eaa50-30ab-4ce1-9557-f4f342c988cb");
  assert.equal(story.slug, "webengage-unveils-black-at-dubai-event");
  assert.equal(story.title, "WebEngage unveils Black, an AI marketing agent, at Dubai event");
  assert.equal(story.excerpt, "WebEngage has launched Black, an AI marketing agent.");
  assert.equal(story.isoDate, "2026-12-11T13:48:31.178Z");
  assert.equal(story.publishedDate, "December 11, 2026");
  assert.equal(story.readTime, "3 min read");
  assert.equal(story.status, "published");
  assert.equal(story.updatedAt, "2026-12-11T14:00:00.000Z");
  assert.deepEqual(story.tags, ["AI", "Marketing"]);
  assert.equal(story.author.name, "Gulf SaaS Review Staff");
  assert.equal(story.isHeroFeatured, undefined);
  assert.equal(story.isTrending, undefined);
  assert.equal(story.content, undefined);
  assert.deepEqual(story.cms.blocks, article().blocks);
  assert.deepEqual(story.cms.source, { name: "TahawulTech", url: "https://example.com/story" });
  assert.equal(story.cms.seoTitle, "WebEngage Launches Black AI Marketing Agent in Dubai");
  assert.equal(story.cms.metaDescription, "WebEngage unveiled Black at EngageMint Dubai 2026.");
  assert.ok(isCmsStory(story));
  assert.ok(!isCmsStory(local("a", "2026-11-01")));
});

test("falls back to the publication time when the CMS has no update time", () => {
  const story = toNewsStory(article({ updatedAt: null }));
  assert.equal(story.updatedAt, "2026-12-11T13:48:31.178Z");
});

test("uses local placeholder images and avatar, never a remote image", () => {
  const story = toNewsStory(article({ imageUrl: "https://cdn.example.com/photo.jpg", imageAlt: "A photo" }));
  for (const src of [story.image, story.featuredImage, story.author.avatar]) {
    assert.match(src, /^\/[a-z]+\/[a-z0-9-]+\.jpg$/);
  }
  assert.equal(story.imageCaption, undefined);
});

test("maps CMS categories to the nearest news section, with a default", () => {
  assert.equal(sectionFor("enterprise-software"), "saas-cloud");
  assert.equal(sectionFor("funding-deals"), "fintech");
  assert.equal(sectionFor("product-launches"), "ai-innovation");
  assert.equal(sectionFor("something-else"), "saas-cloud");
  assert.equal(sectionFor(undefined), "saas-cloud");

  const launch = toNewsStory(article());
  assert.equal(launch.categorySlug, "ai-innovation");
  assert.equal(launch.category, "AI & Innovation");
  const enterprise = toNewsStory(article({ category: { slug: "enterprise-software", name: "Enterprise Software" } }));
  assert.equal(enterprise.categorySlug, "saas-cloud");
  assert.equal(enterprise.category, "SaaS & Cloud");
  const funding = toNewsStory(article({ category: { slug: "funding-deals", name: "Funding & Deals" } }));
  assert.equal(funding.categorySlug, "fintech");
  assert.equal(funding.category, "FinTech");
  const none = toNewsStory(article({ category: null }));
  assert.equal(none.categorySlug, "saas-cloud");
});

test("files a story under the one GCC country its title names, otherwise region-wide", () => {
  const dubai = toNewsStory(article());
  assert.equal(dubai.countryCode, "uae");
  assert.equal(dubai.country, "United Arab Emirates");

  const riyadh = toNewsStory(article({ title: "Riyadh startup raises a seed round" }));
  assert.equal(riyadh.countryCode, "saudi-arabia");
  assert.equal(riyadh.country, "Saudi Arabia");

  const tagged = toNewsStory(article({ title: "Payroll startup raises a seed round", tags: ["Oman"] }));
  assert.equal(tagged.countryCode, "oman");

  const two = toNewsStory(article({ title: "Saudi fund backs a Doha fintech", tags: [] }));
  assert.equal(two.countryCode, "gcc");
  assert.equal(two.country, "GCC Regional");

  const none = toNewsStory(article({ title: "Lexzur details agentic AI push for legal teams", tags: [] }));
  assert.equal(none.countryCode, "gcc");
  assert.equal(none.country, "GCC Regional");

  // Whole words only: "Omanyte" or "dubaier" are not countries.
  const partial = toNewsStory(article({ title: "Bahrainisation of nothing: an Omanyte story", tags: [] }));
  assert.equal(partial.countryCode, "gcc");
});

// ------------------------------------------------------------------------------------ merge

test("merges CMS stories into the site's list, newest first", () => {
  const own = [local("b", "2026-11-20"), local("a", "2026-11-01")];
  const cms = [
    toNewsStory(article({ slug: "new", publishedAt: "2026-12-11T10:00:00.000Z" })),
    toNewsStory(article({ id: "older", slug: "middle", publishedAt: "2026-11-10T10:00:00.000Z" })),
  ];
  const merged = mergeStories(own, cms);
  assert.deepEqual(
    merged.map((s) => s.slug),
    ["new", "b", "middle", "a"]
  );
});

test("the site's own story wins when a slug (or id) clashes", () => {
  const own = [local("same-slug", "2026-11-20", { id: "own-id" })];
  const cms = [
    toNewsStory(article({ slug: "same-slug", publishedAt: "2026-12-11T10:00:00.000Z" })),
    toNewsStory(article({ id: "other", slug: "own-id", publishedAt: "2026-12-11T09:00:00.000Z" })),
  ];
  const merged = mergeStories(own, cms);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].id, "own-id");
  assert.ok(!isCmsStory(merged[0]));
});

test("with no CMS stories the site's list is returned as it was", () => {
  const own = [local("b", "2026-11-20"), local("a", "2026-11-01")];
  assert.equal(mergeStories(own, []), own);
});

// ------------------------------------------------------------------------------------ client wiring

test("is off when CENTRAL_CMS_URL is unset: no request, no stories", async () => {
  let calls = 0;
  const cms = createCmsNews({
    baseUrl: undefined,
    fetchImpl: async () => {
      calls++;
      return jsonResponse({ articles: [] });
    },
  });
  assert.equal(cms.enabled, false);
  assert.deepEqual(await cms.listStories(), []);
  assert.equal(await cms.getStory("anything"), null);
  assert.equal(calls, 0);
});

test("the shared instance reads CENTRAL_CMS_URL and is off when it is unset", async () => {
  delete process.env.CENTRAL_CMS_URL;
  assert.deepEqual(await getCmsStories(), []);
  assert.equal(await getCmsStory("anything"), null);
});

test("lists this site's published articles as stories, cached by Next for 60 s", async () => {
  const requests = [];
  const cms = createCmsNews({
    baseUrl: "http://cms.test/",
    fetchImpl: async (url, init) => {
      requests.push({ url, init });
      return jsonResponse({ articles: [apiRow(), { id: "broken" }] });
    },
  });
  assert.equal(CMS_SITE, "gulf-saas-review");
  const stories = await cms.listStories();
  assert.equal(requests.length, 1);
  assert.match(requests[0].url, /^http:\/\/cms\.test\/api\/public\/articles\?website=gulf-saas-review&limit=\d+$/);
  assert.deepEqual(requests[0].init.next, { revalidate: 60 });
  assert.equal(stories.length, 1);
  const [story] = stories;
  assert.equal(story.id, "cms-766b8688-70bc-46f7-8878-f7a12c2075b3");
  assert.equal(story.categorySlug, "saas-cloud");
  assert.deepEqual(story.tags, ["Security"]);
  // The script is dropped; text arrives as data, never as HTML.
  assert.deepEqual(story.cms.blocks, [
    {
      type: "p",
      inlines: [{ text: "Exposure management company " }, { text: "Tenable", bold: true }, { text: " exhibited." }],
    },
  ]);
});

test("gets one article by slug, or null when the CMS has no such article", async () => {
  const cms = createCmsNews({
    baseUrl: "http://cms.test",
    fetchImpl: async (url) => {
      if (url.startsWith("http://cms.test/api/public/articles/tenable-showcases-exposure-management-at-gitex?website=gulf-saas-review")) {
        return jsonResponse({ article: apiRow() });
      }
      return jsonResponse({ error: "not found" }, 404);
    },
  });
  const story = await cms.getStory("tenable-showcases-exposure-management-at-gitex");
  assert.equal(story?.slug, "tenable-showcases-exposure-management-at-gitex");
  assert.ok(isCmsStory(story));
  assert.equal(await cms.getStory("missing-story"), null);
});

test("never throws when the CMS is down", async () => {
  const messages = [];
  const cms = createCmsNews({
    baseUrl: "http://cms.test",
    fetchImpl: async () => {
      throw new Error("connect ECONNREFUSED");
    },
    log: (m) => messages.push(m),
  });
  assert.deepEqual(await cms.listStories(), []);
  assert.equal(await cms.getStory("some-story"), null);
  assert.ok(messages.length >= 2);
});
