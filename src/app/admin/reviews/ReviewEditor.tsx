"use client";

import { useActionState, useEffect, useRef, useState, startTransition } from "react";
import Link from "next/link";
import type { PricingTier, Software } from "@/types";
import Monogram from "@/components/Monogram";
import { saveReviewAction, deleteReviewAction, type ReviewFormState } from "./actions";

type Option = { value: string; label: string };

interface Props {
  software?: Software;
  categories: Option[];
  otherSoftware: Option[];
  notice?: "created" | "updated";
}

function FieldError({ id, msg }: { id: string; msg?: string }) {
  if (!msg) return null;
  return (
    <p id={id} className="mt-1.5 text-[0.82rem] font-semibold text-terracotta">
      {msg}
    </p>
  );
}

function Label({ htmlFor, children, hint }: { htmlFor: string; children: React.ReactNode; hint?: string }) {
  return (
    <label htmlFor={htmlFor} className="block">
      <span className="text-[0.88rem] font-semibold text-ink">{children}</span>
      {hint && <span className="ml-2 text-[0.78rem] text-ink-3">{hint}</span>}
    </label>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card p-5">
      <h2 className="font-mono text-[0.68rem] font-semibold uppercase tracking-[0.08em] text-ink-3">{title}</h2>
      <div className="mt-3 space-y-4">{children}</div>
    </section>
  );
}

const arabicOptions = [
  "Native UI & RTL",
  "Partial (Portal / Forms)",
  "English Only (Arabic Docs)",
  "Third-Party Localization",
] as const;

const pricingModels = [
  "Monthly Subscription",
  "Free Tier",
  "Tiered Plan",
  "Enterprise Quote",
] as const;

const accentSwatches = ["#0E4B48", "#C24E2A", "#1E6F50", "#1F4E79", "#7C3AED", "#B45309", "#1F1915"];

export default function ReviewEditor({ software, categories, otherSoftware, notice }: Props) {
  const [state, formAction, pending] = useActionState<ReviewFormState, FormData>(saveReviewAction, {});
  const e = state.errors ?? {};
  const err = (k: string) => (e[k] ? { "aria-invalid": true as const, "aria-describedby": `${k}-error` } : {});
  const errCls = (k: string) => (e[k] ? "!border-terracotta bg-terracotta-soft/30" : "");

  const [name, setName] = useState(software?.name ?? "");
  const [accentColor, setAccentColor] = useState(software?.accentColor ?? "#0E4B48");
  const [isVerified, setIsVerified] = useState(software?.isVerifiedReview !== false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [features, setFeatures] = useState(
    software?.keyFeatures?.length
      ? software.keyFeatures
      : [
          { title: "GCC Tax & Compliance", score: 8.5, description: "Handles local VAT, ZATCA or statutory reporting cleanly." },
          { title: "Bilingual Workflow & UI", score: 8.0, description: "Supports regional teams with clear dashboards and exports." },
        ]
  );

  const [tiers, setTiers] = useState<PricingTier[]>(
    software?.pricing.tiers?.length
      ? software.pricing.tiers
      : [
          {
            name: "Standard",
            price: "$29",
            period: "user/month",
            regionalEstimateSAR: "109 SAR/mo",
            regionalEstimateAED: "107 AED/mo",
            description: "Core plan suitable for growing teams across KSA and the UAE.",
            features: ["Core modules included", "VAT & tax reporting", "Email & chat support"],
            highlight: true,
          },
        ]
  );

  const defaultHighlight = Math.max(
    0,
    tiers.findIndex((t) => t.highlight)
  );
  const [highlightIndex, setHighlightIndex] = useState<number>(defaultHighlight);
  const summaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.message) summaryRef.current?.focus();
  }, [state]);

  const isNew = !software;

  function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const fd = new FormData(ev.currentTarget);
    startTransition(() => formAction(fd));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/reviews" className="text-[0.85rem] font-semibold text-ink-3 hover:text-terracotta">
            ← All software reviews
          </Link>
          <h1 className="display mt-1 text-[2rem]">{isNew ? "Add software review" : `Edit ${software.name}`}</h1>
        </div>
        {software && (
          <Link
            href={`/reviews/${software.slug}`}
            target="_blank"
            className="btn btn-sm border-[1.5px] border-rule bg-surface hover:border-ink-3"
          >
            View live review ↗
          </Link>
        )}
      </div>

      {notice === "created" && (
        <p role="status" className="rounded-2xl bg-teal-soft px-4 py-3 text-[0.9rem] font-semibold text-teal">
          Software review created and published to the directory.{" "}
          <Link href={`/reviews/${software?.slug}`} target="_blank" className="underline">
            View it live ↗
          </Link>
        </p>
      )}

      {notice === "updated" && (
        <p role="status" className="rounded-2xl bg-teal-soft px-4 py-3 text-[0.9rem] font-semibold text-teal">
          Changes saved. Public pages and comparisons now reflect this update.{" "}
          <Link href={`/reviews/${software?.slug}`} target="_blank" className="underline">
            View it live ↗
          </Link>
        </p>
      )}

      {state.message && (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="alert"
          className="rounded-2xl border-[1.5px] border-terracotta bg-terracotta-soft px-4 py-3 text-[0.9rem] text-terracotta-deep"
        >
          <p className="font-semibold">{state.message}</p>
          {Object.keys(e).length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.84rem]">
              {Object.entries(e).map(([key, msg]) => (
                <li key={key}>{msg}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {software && <input type="hidden" name="existingSlug" value={software.slug} />}

        {/* ------------------------------------------------ Left main column */}
        <div className="space-y-5 lg:col-span-8">
          <Panel title="Product profile">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="name">Product name</Label>
                <input
                  id="name"
                  name="name"
                  value={name}
                  onChange={(ev) => setName(ev.target.value)}
                  placeholder="e.g. Zoho Books"
                  className={`field mt-1.5 ${errCls("name")}`}
                  {...err("name")}
                />
                <FieldError id="name-error" msg={e.name} />
              </div>
              <div>
                <Label htmlFor="slug" hint="auto-generated if blank">
                  URL slug
                </Label>
                <input
                  id="slug"
                  name="slug"
                  defaultValue={software?.slug ?? ""}
                  placeholder="e.g. zoho-books"
                  className={`field mt-1.5 font-mono text-[0.86rem] ${errCls("slug")}`}
                  {...err("slug")}
                />
                <FieldError id="slug-error" msg={e.slug} />
              </div>
            </div>

            <div>
              <Label htmlFor="tagline">Tagline</Label>
              <input
                id="tagline"
                name="tagline"
                defaultValue={software?.tagline ?? ""}
                placeholder="One-line positioning for GCC buyers"
                className={`field mt-1.5 ${errCls("tagline")}`}
                {...err("tagline")}
              />
              <FieldError id="tagline-error" msg={e.tagline} />
            </div>

            <div>
              <Label htmlFor="description">Overview description</Label>
              <textarea
                id="description"
                name="description"
                rows={4}
                defaultValue={software?.description ?? ""}
                placeholder="Explain what the platform does and how it serves teams in Saudi Arabia, the UAE and the Gulf."
                className={`field mt-1.5 ${errCls("description")}`}
                {...err("description")}
              />
              <FieldError id="description-error" msg={e.description} />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="websiteUrl">Vendor website URL</Label>
                <input
                  id="websiteUrl"
                  name="websiteUrl"
                  type="url"
                  defaultValue={software?.websiteUrl ?? ""}
                  placeholder="https://example.com"
                  className={`field mt-1.5 ${errCls("websiteUrl")}`}
                  {...err("websiteUrl")}
                />
                <FieldError id="websiteUrl-error" msg={e.websiteUrl} />
              </div>
              <div>
                <Label htmlFor="badges" hint="comma-separated">
                  Badges
                </Label>
                <input
                  id="badges"
                  name="badges"
                  defaultValue={software?.badges.join(", ") ?? "ZATCA Ready, UAE VAT"}
                  placeholder="ZATCA Phase 2, Arabic RTL"
                  className="field mt-1.5"
                />
              </div>
            </div>
          </Panel>

          <Panel title="Gulf compliance & regional readiness">
            <div>
              <Label htmlFor="gulfSummary">Regional readiness summary</Label>
              <textarea
                id="gulfSummary"
                name="gulfSummary"
                rows={3}
                defaultValue={software?.gulfSuitabilityAnalysis.summary ?? ""}
                placeholder="Overall assessment of regional readiness, tax rules and Arabic workflow depth."
                className="field mt-1.5"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="zatcaStatus">ZATCA Phase 2 status (KSA)</Label>
                <input
                  id="zatcaStatus"
                  name="zatcaStatus"
                  defaultValue={software?.gulfSuitabilityAnalysis.zatcaStatus ?? ""}
                  placeholder="e.g. Certified Phase 2 or N/A"
                  className="field mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="uaeVatStatus">UAE FTA VAT status</Label>
                <input
                  id="uaeVatStatus"
                  name="uaeVatStatus"
                  defaultValue={software?.gulfSuitabilityAnalysis.uaeVatStatus ?? ""}
                  placeholder="e.g. Full FTA VAT Audit File (FAF)"
                  className="field mt-1.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="arabicExperience">Arabic UX details</Label>
                <textarea
                  id="arabicExperience"
                  name="arabicExperience"
                  rows={2}
                  defaultValue={software?.gulfSuitabilityAnalysis.arabicExperience ?? ""}
                  placeholder="Full RTL layout, bilingual invoices..."
                  className="field mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="regionalSupport">Regional support</Label>
                <textarea
                  id="regionalSupport"
                  name="regionalSupport"
                  rows={2}
                  defaultValue={software?.gulfSuitabilityAnalysis.regionalSupport ?? ""}
                  placeholder="Sun–Thu coverage, local Dubai/Riyadh partners"
                  className="field mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="dataResidency">Data residency</Label>
                <textarea
                  id="dataResidency"
                  name="dataResidency"
                  rows={2}
                  defaultValue={software?.gulfSuitabilityAnalysis.dataResidency ?? ""}
                  placeholder="UAE / Saudi AWS or GCP cloud regions"
                  className="field mt-1.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="localCompliance" hint="one per line">
                  Local compliance checks
                </Label>
                <textarea
                  id="localCompliance"
                  name="localCompliance"
                  rows={3}
                  defaultValue={software?.localCompliance.join("\n") ?? ""}
                  placeholder={"ZATCA Phase 2 Certified\nUAE FTA VAT Compliant"}
                  className="field mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="localIntegrations" hint="one per line">
                  Regional integrations
                </Label>
                <textarea
                  id="localIntegrations"
                  name="localIntegrations"
                  rows={3}
                  defaultValue={software?.localIntegrations.join("\n") ?? ""}
                  placeholder={"PayTabs Middle East\nTap Payments"}
                  className="field mt-1.5"
                />
              </div>
            </div>
          </Panel>

          <Panel title="Strengths, weaknesses & verdict">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="pros" hint="one per line">
                  Pros (strengths)
                </Label>
                <textarea
                  id="pros"
                  name="pros"
                  rows={4}
                  defaultValue={software?.pros.join("\n") ?? ""}
                  placeholder={"Native Arabic RTL interface\nDirect ZATCA QR generation"}
                  className={`field mt-1.5 ${errCls("pros")}`}
                  {...err("pros")}
                />
                <FieldError id="pros-error" msg={e.pros} />
              </div>
              <div>
                <Label htmlFor="cons" hint="one per line">
                  Cons (drawbacks)
                </Label>
                <textarea
                  id="cons"
                  name="cons"
                  rows={4}
                  defaultValue={software?.cons.join("\n") ?? ""}
                  placeholder={"Complex initial setup\nHigher enterprise add-on costs"}
                  className={`field mt-1.5 ${errCls("cons")}`}
                  {...err("cons")}
                />
                <FieldError id="cons-error" msg={e.cons} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="verdictBadge">Verdict badge</Label>
                <input
                  id="verdictBadge"
                  name="verdictBadge"
                  defaultValue={software?.verdict.badge ?? ""}
                  placeholder="e.g. Best All-Round GCC Suite"
                  className={`field mt-1.5 ${errCls("verdictBadge")}`}
                  {...err("verdictBadge")}
                />
                <FieldError id="verdictBadge-error" msg={e.verdictBadge} />
              </div>
              <div>
                <Label htmlFor="deploymentTime">Deployment timeframe</Label>
                <input
                  id="deploymentTime"
                  name="deploymentTime"
                  defaultValue={software?.deploymentTime ?? "2 - 4 Weeks"}
                  placeholder="e.g. 2 - 4 Weeks"
                  className="field mt-1.5"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="verdictSummary">Editorial verdict summary</Label>
              <textarea
                id="verdictSummary"
                name="verdictSummary"
                rows={3}
                defaultValue={software?.verdict.summary ?? ""}
                placeholder="Final recommendation for Gulf decision-makers."
                className={`field mt-1.5 ${errCls("verdictSummary")}`}
                {...err("verdictSummary")}
              />
              <FieldError id="verdictSummary-error" msg={e.verdictSummary} />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="bestFor">Best for</Label>
                <textarea
                  id="bestFor"
                  name="bestFor"
                  rows={2}
                  defaultValue={software?.verdict.bestFor ?? ""}
                  placeholder="Fast-growing Saudi and UAE SMEs needing localized tax compliance"
                  className={`field mt-1.5 ${errCls("bestFor")}`}
                  {...err("bestFor")}
                />
                <FieldError id="bestFor-error" msg={e.bestFor} />
              </div>
              <div>
                <Label htmlFor="notRecommendedFor">Not recommended for</Label>
                <textarea
                  id="notRecommendedFor"
                  name="notRecommendedFor"
                  rows={2}
                  defaultValue={software?.verdict.notRecommendedFor ?? ""}
                  placeholder="Teams needing legacy on-premise manufacturing"
                  className={`field mt-1.5 ${errCls("notRecommendedFor")}`}
                  {...err("notRecommendedFor")}
                />
                <FieldError id="notRecommendedFor-error" msg={e.notRecommendedFor} />
              </div>
            </div>
          </Panel>

          <Panel title="Feature scores (0–10)">
            <div className="space-y-3">
              {features.map((feat, i) => (
                <div key={i} className="rounded-2xl border-[1.5px] border-rule bg-paper-2 p-4 space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      name="featureTitle"
                      value={feat.title}
                      onChange={(ev) =>
                        setFeatures((prev) => prev.map((f, idx) => (idx === i ? { ...f, title: ev.target.value } : f)))
                      }
                      placeholder="Feature capability title"
                      className="field flex-1 font-semibold"
                    />
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[0.72rem] uppercase text-ink-3">Score</span>
                      <input
                        name="featureScore"
                        type="number"
                        step="0.1"
                        min="1"
                        max="10"
                        value={feat.score}
                        onChange={(ev) =>
                          setFeatures((prev) =>
                            prev.map((f, idx) =>
                              idx === i ? { ...f, score: Number.parseFloat(ev.target.value) || 0 } : f
                            )
                          )
                        }
                        className="field w-20 text-center font-mono"
                      />
                    </div>
                    {features.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setFeatures((prev) => prev.filter((_, idx) => idx !== i))}
                        className="text-[0.8rem] font-semibold text-ink-3 hover:text-terracotta"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <textarea
                    name="featureDescription"
                    rows={2}
                    value={feat.description}
                    onChange={(ev) =>
                      setFeatures((prev) =>
                        prev.map((f, idx) => (idx === i ? { ...f, description: ev.target.value } : f))
                      )
                    }
                    placeholder="What did we observe in regional usage?"
                    className="field"
                  />
                </div>
              ))}
              <FieldError id="keyFeatures-error" msg={e.keyFeatures} />
              <button
                type="button"
                onClick={() => setFeatures((prev) => [...prev, { title: "", score: 8.0, description: "" }])}
                className="btn btn-sm border-[1.5px] border-rule bg-surface hover:border-ink-3"
              >
                + Add feature score
              </button>
            </div>
          </Panel>

          <Panel title="Pricing & tiers">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <Label htmlFor="pricingModel">Model</Label>
                <select
                  id="pricingModel"
                  name="pricingModel"
                  defaultValue={software?.pricing.model ?? "Monthly Subscription"}
                  className="field mt-1.5"
                >
                  {pricingModels.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="startingPrice">Starting price</Label>
                <input
                  id="startingPrice"
                  name="startingPrice"
                  defaultValue={software?.pricing.startingPrice ?? "$29"}
                  placeholder="$29 or Free"
                  className={`field mt-1.5 ${errCls("startingPrice")}`}
                  {...err("startingPrice")}
                />
                <FieldError id="startingPrice-error" msg={e.startingPrice} />
              </div>
              <div>
                <Label htmlFor="currency">Currency</Label>
                <input
                  id="currency"
                  name="currency"
                  defaultValue={software?.pricing.currency ?? "USD"}
                  placeholder="USD / SAR / AED"
                  className="field mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="billingPeriod">Billing unit</Label>
                <input
                  id="billingPeriod"
                  name="billingPeriod"
                  defaultValue={software?.pricing.billingPeriod ?? "per user / month"}
                  placeholder="per user / month"
                  className="field mt-1.5"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="regionalNote">Regional pricing note (SAR / AED context)</Label>
              <input
                id="regionalNote"
                name="regionalNote"
                defaultValue={software?.pricing.regionalNote ?? ""}
                placeholder="Approx. 109 SAR / 107 AED per user/month."
                className="field mt-1.5"
              />
            </div>

            <div className="space-y-3 pt-2">
              <p className="font-mono text-[0.68rem] font-semibold uppercase tracking-[0.08em] text-ink-3">Plans / Tiers</p>
              {tiers.map((tier, i) => (
                <div key={i} className="rounded-2xl border-[1.5px] border-rule bg-paper-2 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[0.72rem] font-semibold uppercase text-terracotta">
                      Tier {i + 1}
                    </span>
                    <div className="flex items-center gap-4">
                      <label className="flex items-center gap-1.5 text-[0.8rem] font-semibold text-ink-2">
                        <input
                          type="radio"
                          name="tierHighlight"
                          value={String(i)}
                          checked={highlightIndex === i}
                          onChange={() => setHighlightIndex(i)}
                          className="accent-[#C24E2A]"
                        />
                        Recommended tier
                      </label>
                      {tiers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setTiers((prev) => prev.filter((_, idx) => idx !== i));
                            setHighlightIndex((prevIdx) => {
                              if (prevIdx === i) return 0;
                              if (prevIdx > i) return prevIdx - 1;
                              return prevIdx;
                            });
                          }}
                          className="text-[0.8rem] font-semibold text-ink-3 hover:text-terracotta"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <input
                      name="tierName"
                      value={tier.name}
                      onChange={(ev) =>
                        setTiers((prev) => prev.map((t, idx) => (idx === i ? { ...t, name: ev.target.value } : t)))
                      }
                      placeholder="Tier name (e.g. Pro)"
                      className="field font-semibold"
                    />
                    <input
                      name="tierPrice"
                      value={tier.price}
                      onChange={(ev) =>
                        setTiers((prev) => prev.map((t, idx) => (idx === i ? { ...t, price: ev.target.value } : t)))
                      }
                      placeholder="Price (e.g. $49)"
                      className="field"
                    />
                    <input
                      name="tierPeriod"
                      value={tier.period}
                      onChange={(ev) =>
                        setTiers((prev) => prev.map((t, idx) => (idx === i ? { ...t, period: ev.target.value } : t)))
                      }
                      placeholder="Period (e.g. user/month)"
                      className="field"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      name="tierSAR"
                      value={tier.regionalEstimateSAR ?? ""}
                      onChange={(ev) =>
                        setTiers((prev) =>
                          prev.map((t, idx) => (idx === i ? { ...t, regionalEstimateSAR: ev.target.value } : t))
                        )
                      }
                      placeholder="Saudi estimate (e.g. 184 SAR/mo)"
                      className="field"
                    />
                    <input
                      name="tierAED"
                      value={tier.regionalEstimateAED ?? ""}
                      onChange={(ev) =>
                        setTiers((prev) =>
                          prev.map((t, idx) => (idx === i ? { ...t, regionalEstimateAED: ev.target.value } : t))
                        )
                      }
                      placeholder="UAE estimate (e.g. 180 AED/mo)"
                      className="field"
                    />
                  </div>
                  <input
                    name="tierDescription"
                    value={tier.description}
                    onChange={(ev) =>
                      setTiers((prev) =>
                        prev.map((t, idx) => (idx === i ? { ...t, description: ev.target.value } : t))
                      )
                    }
                    placeholder="Short plan description"
                    className="field"
                  />
                  <textarea
                    name="tierFeatures"
                    rows={3}
                    value={tier.features.join("\n")}
                    onChange={(ev) =>
                      setTiers((prev) =>
                        prev.map((t, idx) => (idx === i ? { ...t, features: ev.target.value.split("\n") } : t))
                      )
                    }
                    placeholder="Plan features (one per line)"
                    className="field"
                  />
                </div>
              ))}
              <FieldError id="tiers-error" msg={e.tiers} />
              <button
                type="button"
                onClick={() =>
                  setTiers((prev) => [
                    ...prev,
                    { name: "", price: "", period: "user/month", description: "", features: [] },
                  ])
                }
                className="btn btn-sm border-[1.5px] border-rule bg-surface hover:border-ink-3"
              >
                + Add pricing tier
              </button>
            </div>
          </Panel>
        </div>

        {/* ------------------------------------------------ Right sidebar */}
        <aside className="space-y-5 lg:col-span-4">
          <Panel title="Save & publish">
            <button type="submit" disabled={pending} className="btn btn-accent w-full disabled:opacity-60">
              {pending ? "Saving…" : isNew ? "Add software review" : "Save review changes"}
            </button>
            <p className="text-[0.8rem] text-ink-3">
              Changes go live immediately across the reviews directory, comparison tool, and homepage scoreboard.
            </p>
          </Panel>

          <Panel title="Category & markets">
            <div>
              <Label htmlFor="category">Category</Label>
              <select
                id="category"
                name="category"
                defaultValue={software?.category ?? categories[0]?.value ?? ""}
                className={`field mt-1.5 ${errCls("category")}`}
                {...err("category")}
              >
                {categories.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <FieldError id="category-error" msg={e.category} />
            </div>

            <fieldset>
              <legend className="text-[0.88rem] font-semibold text-ink">Target Gulf markets</legend>
              <div className="mt-2 space-y-1.5">
                {(["Saudi Arabia", "UAE", "GCC"] as const).map((mkt) => (
                  <label key={mkt} className="flex items-center gap-2 text-[0.88rem]">
                    <input
                      type="checkbox"
                      name="countrySuitability"
                      value={mkt}
                      defaultChecked={software ? software.countrySuitability.includes(mkt) : true}
                      className="h-4 w-4 accent-[#0E4B48]"
                    />
                    {mkt}
                  </label>
                ))}
              </div>
              <FieldError id="countrySuitability-error" msg={e.countrySuitability} />
            </fieldset>

            <div>
              <Label htmlFor="arabicSupport">Arabic support level</Label>
              <select
                id="arabicSupport"
                name="arabicSupport"
                defaultValue={software?.arabicSupport ?? "Native UI & RTL"}
                className="field mt-1.5"
              >
                {arabicOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </Panel>

          <Panel title="Scores & appearance">
            <div className="flex items-center gap-3 rounded-2xl bg-paper-2 p-3">
              <Monogram name={name || "SR"} color={accentColor} />
              <div>
                <p className="text-[0.86rem] font-semibold text-ink">{name || "Product preview"}</p>
                <p className="font-mono text-[0.72rem] text-ink-3">Monogram badge</p>
              </div>
            </div>

            <div>
              <Label htmlFor="accentColor">Brand accent colour</Label>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {accentSwatches.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setAccentColor(hex)}
                    aria-label={`Use color ${hex}`}
                    className={`h-7 w-7 rounded-full border-2 transition-transform ${
                      accentColor.toUpperCase() === hex.toUpperCase()
                        ? "scale-110 border-ink ring-2 ring-sand"
                        : "border-transparent"
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <input
                  id="accentColor"
                  name="accentColor"
                  value={accentColor}
                  onChange={(ev) => setAccentColor(ev.target.value)}
                  className="field !min-h-8 w-24 font-mono text-[0.78rem]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="verdictScore">Editorial score (1–10)</Label>
                <input
                  id="verdictScore"
                  name="verdictScore"
                  type="number"
                  step="0.1"
                  min="1"
                  max="10"
                  defaultValue={software?.verdict.score ?? 8.5}
                  className="field mt-1.5 font-mono"
                />
              </div>
              <div>
                <Label htmlFor="easeOfUse">Ease of use (1–10)</Label>
                <input
                  id="easeOfUse"
                  name="easeOfUse"
                  type="number"
                  step="0.1"
                  min="1"
                  max="10"
                  defaultValue={software?.easeOfUse ?? 8.2}
                  className="field mt-1.5 font-mono"
                />
              </div>
              <div>
                <Label htmlFor="rating">User rating (1–5)</Label>
                <input
                  id="rating"
                  name="rating"
                  type="number"
                  step="0.1"
                  min="1"
                  max="5"
                  defaultValue={software?.rating ?? 4.5}
                  className="field mt-1.5 font-mono"
                />
              </div>
              <div>
                <Label htmlFor="reviewCount">Review count</Label>
                <input
                  id="reviewCount"
                  name="reviewCount"
                  type="number"
                  min="0"
                  defaultValue={software?.reviewCount ?? 12}
                  className="field mt-1.5 font-mono"
                />
              </div>
            </div>

            <div className="border-t-[1.5px] border-dashed border-rule pt-3 space-y-2">
              <label className="flex items-center gap-2 text-[0.86rem] font-semibold">
                <input
                  type="checkbox"
                  name="isVerifiedReview"
                  checked={isVerified}
                  onChange={(ev) => setIsVerified(ev.target.checked)}
                  className="h-4 w-4 accent-[#C24E2A]"
                />
                Verified hands-on review
              </label>
              {!isVerified && (
                <div>
                  <Label htmlFor="sampleNotice">Evaluation notice</Label>
                  <input
                    id="sampleNotice"
                    name="sampleNotice"
                    defaultValue={
                      software?.sampleNotice ??
                      "Illustrative evaluation profile based on public GCC specifications."
                    }
                    className="field mt-1.5 text-[0.82rem]"
                  />
                </div>
              )}
            </div>
          </Panel>

          <Panel title="Similar alternatives">
            <fieldset>
              <legend className="sr-only">Similar software alternatives</legend>
              <div className="grid max-h-48 grid-cols-1 gap-1.5 overflow-y-auto">
                {otherSoftware.map((o) => (
                  <label key={o.value} className="flex items-center gap-2 text-[0.85rem]">
                    <input
                      type="checkbox"
                      name="similarSoftwareSlugs"
                      value={o.value}
                      defaultChecked={software?.similarSoftwareSlugs?.includes(o.value)}
                      className="h-4 w-4 accent-[#0E4B48]"
                    />
                    {o.label}
                  </label>
                ))}
              </div>
            </fieldset>
          </Panel>
        </aside>
      </form>

      {software && (
        <section className="card flex flex-wrap items-center justify-between gap-3 border-terracotta-soft p-5">
          <div>
            <h2 className="font-semibold">Delete this software review</h2>
            <p className="text-[0.84rem] text-ink-3">
              Removes {software.name} from the public reviews directory and comparison matrix. This can&rsquo;t be undone.
            </p>
          </div>
          {confirmDelete ? (
            <form action={deleteReviewAction} className="flex items-center gap-2">
              <input type="hidden" name="slug" value={software.slug} />
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="btn btn-sm border-[1.5px] border-rule bg-surface"
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-sm bg-terracotta-deep text-white hover:bg-[#7d2e16]">
                Yes, delete review
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="btn btn-sm border-[1.5px] border-terracotta text-terracotta hover:bg-terracotta-soft"
            >
              Delete review
            </button>
          )}
        </section>
      )}
    </div>
  );
}
