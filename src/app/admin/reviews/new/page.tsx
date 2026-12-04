import { requireAdmin } from "@/lib/admin-auth";
import { getAllSoftware } from "@/lib/software-store";
import { categories } from "@/data/categories";
import ReviewEditor from "../ReviewEditor";

export default async function NewReviewAdminPage() {
  await requireAdmin();
  const allSoftware = await getAllSoftware();
  const categoryOptions = categories.map((c) => ({ value: c.id, label: c.name }));
  const otherOptions = allSoftware.map((s) => ({ value: s.slug, label: s.name }));

  return <ReviewEditor categories={categoryOptions} otherSoftware={otherOptions} />;
}
