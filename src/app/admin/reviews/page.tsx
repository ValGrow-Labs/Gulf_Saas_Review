import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { readStories } from "@/lib/news-store";
import { getAllSoftware } from "@/lib/software-store";
import { categories } from "@/data/categories";
import { articles } from "@/data/articles";
import Monogram from "@/components/Monogram";
import { arabicLabel, marketsLabel } from "@/lib/format";

type SP = Promise<{ [k: string]: string | string[] | undefined }>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

function href(params: Record<string, string>) {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v));
  const s = qs.toString();
  return s ? `/admin/reviews?${s}` : "/admin/reviews";
}

export default async function ReviewsAdminPage({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = one(sp.q).trim();
  const category = one(sp.category);
  const arabic = one(sp.arabic);

  const [allStories, allSoftware] = await Promise.all([readStories(), getAllSoftware()]);
  const publishedStoriesCount = allStories.filter((s) => s.status === "published").length;
  const draftStoriesCount = allStories.filter((s) => s.status === "draft").length;

  const needle = q.toLowerCase();
  const items = allSoftware.filter(
    (s) =>
      (!category || s.category === category) &&
      (!arabic || (arabic === "native" ? s.arabicSupport === "Native UI & RTL" : s.arabicSupport !== "Native UI & RTL")) &&
      (!needle ||
        s.name.toLowerCase().includes(needle) ||
        s.tagline.toLowerCase().includes(needle) ||
        s.categoryName.toLowerCase().includes(needle) ||
        s.localCompliance.some((c) => c.toLowerCase().includes(needle)))
  );

  return (
    <div className="space-y-6">
      {one(sp.deleted) && (
        <p role="status" className="rounded-2xl bg-teal-soft px-4 py-3 text-[0.9rem] font-semibold text-teal">
          Software review deleted. The public directory has been updated.
        </p>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker kicker-accent">Admin dashboard</p>
          <h1 className="display mt-1 text-[2.2rem]">Software Reviews Manager</h1>
          <p className="mt-1 text-[0.9rem] text-ink-3">
            {allSoftware.length} reviewed products across {categories.length} Gulf SaaS categories.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/stories" className="btn btn-sm border-[1.5px] border-rule bg-surface hover:border-ink-3">
            ← News stories
          </Link>
          <Link href="/admin/reviews/new" className="btn btn-accent">
            + Add review
          </Link>
        </div>
      </div>

      {/* Interactive section switcher matching Overview KPI cards */}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Link href="/admin/stories?status=published" className="card p-4 transition-colors hover:border-teal">
          <dt className="font-mono text-[0.68rem] font-semibold uppercase tracking-[0.07em] text-ink-3">Published news</dt>
          <dd className="display mt-1 text-[2rem] text-teal">{publishedStoriesCount}</dd>
        </Link>
        <Link href="/admin/stories?status=draft" className="card p-4 transition-colors hover:border-terracotta">
          <dt className="font-mono text-[0.68rem] font-semibold uppercase tracking-[0.07em] text-ink-3">Drafts</dt>
          <dd className="display mt-1 text-[2rem] text-terracotta">{draftStoriesCount}</dd>
        </Link>
        <Link
          href="/admin/reviews"
          aria-current="page"
          className="card border-terracotta bg-terracotta-soft/25 p-4 ring-1 ring-terracotta/30"
        >
          <dt className="flex items-center justify-between font-mono text-[0.68rem] font-semibold uppercase tracking-[0.07em] text-terracotta-deep">
            <span>Software reviews</span>
            <span>Active</span>
          </dt>
          <dd className="display mt-1 text-[2rem] text-ink">{allSoftware.length}</dd>
        </Link>
        <div className="card p-4">
          <dt className="font-mono text-[0.68rem] font-semibold uppercase tracking-[0.07em] text-ink-3">Buyer guides</dt>
          <dd className="display mt-1 text-[2rem] text-ink">{articles.length}</dd>
        </div>
      </dl>

      <div className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <Link
            href={href({ q, category })}
            aria-current={!arabic ? "page" : undefined}
            className="chip !min-h-8 !py-1 !text-[0.82rem]"
          >
            All <span className="num text-[0.72rem] opacity-70">{allSoftware.length}</span>
          </Link>
          <Link
            href={href({ q, category, arabic: "native" })}
            aria-current={arabic === "native" ? "page" : undefined}
            className="chip !min-h-8 !py-1 !text-[0.82rem]"
          >
            Native Arabic RTL{" "}
            <span className="num text-[0.72rem] opacity-70">
              {allSoftware.filter((s) => s.arabicSupport === "Native UI & RTL").length}
            </span>
          </Link>
          {(q || category || arabic) && (
            <Link href="/admin/reviews" className="ml-1 text-[0.8rem] font-semibold text-terracotta hover:underline">
              Clear filters
            </Link>
          )}
        </div>

        <form action="/admin/reviews" className="flex flex-col gap-2 sm:flex-row">
          {arabic && <input type="hidden" name="arabic" value={arabic} />}
          <label className="sr-only" htmlFor="category">
            Category
          </label>
          <select id="category" name="category" defaultValue={category} className="field !min-h-10 !py-1.5 sm:w-52">
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="q">
            Search reviews
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Search name, ZATCA, category"
            className="field !min-h-10 !py-1.5 sm:w-64"
          />
          <button type="submit" className="btn btn-primary btn-sm !min-h-10">
            Filter
          </button>
        </form>
      </div>

      {items.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="h-card text-[1.3rem]">No software reviews match.</p>
          <p className="mt-1 text-[0.9rem] text-ink-3">Clear the search filter or add a new product review.</p>
          <div className="mt-4 flex justify-center gap-2">
            <Link href="/admin/reviews" className="btn btn-outline btn-sm">
              Clear filters
            </Link>
            <Link href="/admin/reviews/new" className="btn btn-accent btn-sm">
              + Add review
            </Link>
          </div>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-[0.88rem]">
              <thead className="bg-sand-soft font-mono text-[0.66rem] uppercase tracking-[0.07em] text-ink-2">
                <tr>
                  <th scope="col" className="px-4 py-3">Product</th>
                  <th scope="col" className="px-3 py-3">Category</th>
                  <th scope="col" className="px-3 py-3">Markets</th>
                  <th scope="col" className="px-3 py-3">Arabic</th>
                  <th scope="col" className="px-3 py-3">From</th>
                  <th scope="col" className="px-3 py-3">Score</th>
                  <th scope="col" className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((sw) => (
                  <tr key={sw.id} className="border-t-[1.5px] border-dashed border-rule align-middle hover:bg-paper">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Monogram name={sw.name} color={sw.accentColor} size="sm" />
                        <span className="min-w-0">
                          <Link
                            href={`/admin/reviews/${encodeURIComponent(sw.slug)}`}
                            className="block font-semibold hover:text-terracotta"
                          >
                            {sw.name}
                          </Link>
                          <span className="mt-0.5 block max-w-[34ch] truncate text-[0.76rem] text-ink-3">
                            {sw.tagline}
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-ink-2">{sw.categoryName}</td>
                    <td className="px-3 py-3">
                      <span className="tag tag-teal">{marketsLabel(sw)}</span>
                    </td>
                    <td className="px-3 py-3 text-ink-2">{arabicLabel(sw.arabicSupport)}</td>
                    <td className="num px-3 py-3 text-[0.82rem] font-semibold text-ink">{sw.pricing.startingPrice}</td>
                    <td className="px-3 py-3">
                      <span className="num rounded-full bg-teal px-2.5 py-0.5 text-[0.78rem] font-semibold text-paper">
                        {sw.verdict.score.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <Link
                          href={`/admin/reviews/${encodeURIComponent(sw.slug)}`}
                          className="btn btn-sm btn-primary !min-h-8 !px-3"
                        >
                          Edit
                        </Link>
                        <Link
                          href={`/reviews/${sw.slug}`}
                          target="_blank"
                          className="btn btn-sm !min-h-8 !px-3 border-[1.5px] border-rule bg-surface hover:border-ink-3"
                        >
                          View ↗
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
