"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { readSoftware, writeSoftware } from "@/lib/software-store";
import { categories } from "@/data/categories";
import type { ArabicSupportLevel, Country, PricingTier, Software } from "@/types";

export type ReviewFormState = { errors?: Record<string, string>; message?: string };

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

const linesOf = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-*•]\s*/, "").trim())
    .filter(Boolean);

const commaList = (text: string) =>
  text
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

const VALID_COUNTRIES: Country[] = ["Saudi Arabia", "UAE", "GCC"];
const VALID_ARABIC: ArabicSupportLevel[] = [
  "Native UI & RTL",
  "Partial (Portal / Forms)",
  "English Only (Arabic Docs)",
  "Third-Party Localization",
];
const VALID_PRICING_MODELS: Software["pricing"]["model"][] = [
  "Free Tier",
  "Monthly Subscription",
  "Enterprise Quote",
  "Tiered Plan",
];

function clampNumber(raw: string, min: number, max: number, fallback: number): number {
  const n = Number.parseFloat(raw);
  if (Number.isNaN(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n * 10) / 10));
}

export async function saveReviewAction(_prev: ReviewFormState, formData: FormData): Promise<ReviewFormState> {
  await requireAdmin();

  const errors: Record<string, string> = {};
  const items = await readSoftware();
  const existingSlug = str(formData, "existingSlug");
  const existing = existingSlug ? items.find((s) => s.slug === existingSlug || s.id === existingSlug) : undefined;
  if (existingSlug && !existing) {
    return { message: "This software review no longer exists. It may have been deleted in another tab." };
  }

  const name = str(formData, "name");
  const tagline = str(formData, "tagline");
  const description = str(formData, "description");
  const categorySlug = str(formData, "category");
  const categoryObj = categories.find((c) => c.slug === categorySlug || c.id === categorySlug);

  if (name.length < 2) errors.name = "Enter the software product name (at least 2 characters).";
  if (tagline.length < 10) errors.tagline = "Write a concise one-line tagline (at least 10 characters).";
  if (description.length < 30) errors.description = "Write a full overview description (at least 30 characters).";
  if (!categoryObj) errors.category = "Choose a software category.";

  const slugInput = slugify(str(formData, "slug") || name);
  if (!slugInput) {
    errors.slug = "The web address can only contain letters, numbers, and dashes.";
  } else if (items.some((s) => (s.slug === slugInput || s.id === slugInput) && s.slug !== existing?.slug)) {
    errors.slug = "Another product already uses this slug. Change it slightly.";
  }

  const rawWebsiteUrl = str(formData, "websiteUrl");
  const normalizedUrl = rawWebsiteUrl && !/^https?:\/\//i.test(rawWebsiteUrl) ? `https://${rawWebsiteUrl}` : rawWebsiteUrl;
  let websiteUrl = "";
  try {
    const parsed = new URL(normalizedUrl);
    if ((parsed.protocol === "http:" || parsed.protocol === "https:") && parsed.hostname.includes(".")) {
      websiteUrl = parsed.toString();
    } else {
      errors.websiteUrl = "Enter a valid website URL (e.g. https://example.com).";
    }
  } catch {
    errors.websiteUrl = "Enter a valid website URL (e.g. https://example.com).";
  }

  const countrySuitability = formData
    .getAll("countrySuitability")
    .map(String)
    .filter((c): c is Country => VALID_COUNTRIES.includes(c as Country));
  if (countrySuitability.length === 0) errors.countrySuitability = "Select at least one GCC market.";

  const arabicRaw = str(formData, "arabicSupport") as ArabicSupportLevel;
  const arabicSupport: ArabicSupportLevel = VALID_ARABIC.includes(arabicRaw) ? arabicRaw : "English Only (Arabic Docs)";

  const pricingModelRaw = str(formData, "pricingModel") as Software["pricing"]["model"];
  const pricingModel = VALID_PRICING_MODELS.includes(pricingModelRaw) ? pricingModelRaw : "Monthly Subscription";
  const startingPrice = str(formData, "startingPrice");
  const currency = str(formData, "currency") || "USD";
  const billingPeriod = str(formData, "billingPeriod") || "per user / month";
  const regionalNote = str(formData, "regionalNote");
  if (!startingPrice) errors.startingPrice = "Enter a starting price (e.g. $37, Free, or Custom).";

  const deploymentTime = str(formData, "deploymentTime") || "2 - 4 Weeks";
  const score = clampNumber(str(formData, "verdictScore"), 1, 10, 8.0);
  const easeOfUse = clampNumber(str(formData, "easeOfUse"), 1, 10, 8.0);
  const rating = clampNumber(str(formData, "rating"), 1, 5, 4.5);
  const reviewCount = Math.max(0, Math.round(Number(str(formData, "reviewCount") || "1") || 0));

  const verdictBadge = str(formData, "verdictBadge");
  const verdictSummary = str(formData, "verdictSummary");
  const bestFor = str(formData, "bestFor");
  const notRecommendedFor = str(formData, "notRecommendedFor");
  if (!verdictBadge) errors.verdictBadge = "Enter a short verdict badge (e.g. Best for ZATCA & SMEs).";
  if (verdictSummary.length < 20) errors.verdictSummary = "Write an editorial verdict summary (at least 20 characters).";
  if (!bestFor) errors.bestFor = "Specify which teams this software is best for.";
  if (!notRecommendedFor) errors.notRecommendedFor = "Specify who should look elsewhere.";

  const pros = linesOf(str(formData, "pros"));
  const cons = linesOf(str(formData, "cons"));
  if (pros.length === 0) errors.pros = "Add at least one strength (one per line).";
  if (cons.length === 0) errors.cons = "Add at least one weakness or limitation (one per line).";

  const summary = str(formData, "gulfSummary") || verdictSummary;
  const zatcaStatus = str(formData, "zatcaStatus");
  const uaeVatStatus = str(formData, "uaeVatStatus");
  const arabicExperience = str(formData, "arabicExperience") || "Standard interface localization.";
  const regionalSupport = str(formData, "regionalSupport") || "Email and ticket support during GCC hours.";
  const dataResidency = str(formData, "dataResidency") || "Global cloud hosting.";

  const localCompliance = linesOf(str(formData, "localCompliance"));
  const localIntegrations = linesOf(str(formData, "localIntegrations"));
  const badges = commaList(str(formData, "badges"));

  // Key features parallel arrays
  const featureTitles = formData.getAll("featureTitle").map((v) => String(v).trim());
  const featureScores = formData.getAll("featureScore").map((v) => String(v).trim());
  const featureDescs = formData.getAll("featureDescription").map((v) => String(v).trim());
  const keyFeatures = featureTitles
    .map((title, i) => ({
      title,
      score: clampNumber(featureScores[i] ?? "8", 1, 10, 8.0),
      description: featureDescs[i] ?? "",
    }))
    .filter((f) => f.title || f.description);

  if (keyFeatures.some((f) => !f.title || !f.description)) {
    errors.keyFeatures = "Each key feature needs both a title and a description, or remove it.";
  }

  // Pricing tiers parallel arrays
  const tierNames = formData.getAll("tierName").map((v) => String(v).trim());
  const tierPrices = formData.getAll("tierPrice").map((v) => String(v).trim());
  const tierPeriods = formData.getAll("tierPeriod").map((v) => String(v).trim());
  const tierSAR = formData.getAll("tierSAR").map((v) => String(v).trim());
  const tierAED = formData.getAll("tierAED").map((v) => String(v).trim());
  const tierDescs = formData.getAll("tierDescription").map((v) => String(v).trim());
  const tierFeatures = formData.getAll("tierFeatures").map((v) => String(v));
  const tierHighlightIdx = str(formData, "tierHighlight");

  const tiers: PricingTier[] = tierNames
    .map((tierName, i) => ({
      name: tierName,
      price: tierPrices[i] || startingPrice,
      period: tierPeriods[i] || "month",
      ...(tierSAR[i] ? { regionalEstimateSAR: tierSAR[i] } : {}),
      ...(tierAED[i] ? { regionalEstimateAED: tierAED[i] } : {}),
      description: tierDescs[i] || "",
      features: linesOf(tierFeatures[i] ?? ""),
      ...(tierHighlightIdx === String(i) ? { highlight: true } : {}),
    }))
    .filter((t) => t.name || t.description || t.features.length > 0);

  if (tiers.length === 0) {
    errors.tiers = "Add at least one pricing tier.";
  } else if (tiers.some((t) => !t.name || !t.price)) {
    errors.tiers = "Every pricing tier must include a tier name and price.";
  }

  if (Object.keys(errors).length > 0) {
    return { errors, message: "Fix the highlighted fields and save again." };
  }

  const validSlugs = new Set(items.map((s) => s.slug));
  const similarSoftwareSlugs = formData
    .getAll("similarSoftwareSlugs")
    .map(String)
    .filter((s) => validSlugs.has(s) && s !== slugInput)
    .slice(0, 4);

  const isVerifiedReview = formData.get("isVerifiedReview") === "on";
  const sampleNotice = str(formData, "sampleNotice");
  const accentColor = /^#[0-9a-fA-F]{6}$/.test(str(formData, "accentColor")) ? str(formData, "accentColor") : "#0E4B48";

  const record: Software = {
    id: existing?.id ?? slugInput,
    slug: slugInput,
    name,
    tagline,
    description,
    category: categoryObj!.id,
    categoryName: categoryObj!.name,
    rating,
    reviewCount,
    isVerifiedReview,
    ...(isVerifiedReview ? {} : { sampleNotice: sampleNotice || "Editorial evaluation based on GCC compliance benchmarks." }),
    countrySuitability,
    arabicSupport,
    localCompliance,
    localIntegrations,
    pricing: {
      model: pricingModel,
      startingPrice,
      currency,
      billingPeriod,
      regionalNote,
      tiers,
    },
    easeOfUse,
    deploymentTime,
    pros,
    cons,
    keyFeatures:
      keyFeatures.length > 0
        ? keyFeatures
        : [{ title: "Core Gulf Workflow", score, description: summary }],
    gulfSuitabilityAnalysis: {
      summary,
      ...(zatcaStatus ? { zatcaStatus } : {}),
      ...(uaeVatStatus ? { uaeVatStatus } : {}),
      arabicExperience,
      regionalSupport,
      dataResidency,
    },
    verdict: {
      score,
      badge: verdictBadge,
      summary: verdictSummary,
      bestFor,
      notRecommendedFor,
    },
    similarSoftwareSlugs,
    websiteUrl,
    accentColor,
    badges,
  };

  const next = existing
    ? items.map((s) => (s.slug === existing.slug ? record : s))
    : [record, ...items];

  await writeSoftware(next);
  revalidatePath("/", "layout");
  redirect(`/admin/reviews/${encodeURIComponent(record.slug)}?saved=${existing ? "updated" : "created"}`);
}

export async function deleteReviewAction(formData: FormData) {
  await requireAdmin();
  const slug = str(formData, "slug");
  const items = await readSoftware();
  const next = items.filter((s) => s.slug !== slug && s.id !== slug);
  await writeSoftware(next);
  revalidatePath("/", "layout");
  redirect("/admin/reviews?deleted=1");
}
