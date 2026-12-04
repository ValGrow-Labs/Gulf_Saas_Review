import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { getAllSoftware, getSoftwareBySlug } from "@/lib/software-store";
import { categories } from "@/data/categories";
import ReviewEditor from "../ReviewEditor";

export default async function EditReviewAdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  await requireAdmin();
  const [{ slug }, sp, allSoftware] = await Promise.all([params, searchParams, getAllSoftware()]);
  const software = await getSoftwareBySlug(decodeURIComponent(slug));
  if (!software) notFound();

  const categoryOptions = categories.map((c) => ({ value: c.id, label: c.name }));
  const otherOptions = allSoftware
    .filter((s) => s.slug !== software.slug)
    .map((s) => ({ value: s.slug, label: s.name }));
  const notice = sp.saved === "created" || sp.saved === "updated" ? sp.saved : undefined;

  return <ReviewEditor software={software} categories={categoryOptions} otherSoftware={otherOptions} notice={notice} />;
}
