import React, { Suspense } from "react";
import type { Metadata } from "next";
import CompareClient from "./CompareClient";

export const metadata: Metadata = {
  title: "Compare Business Software Side-by-Side",
  description:
    "Compare software features, ZATCA Phase 2 compliance, UAE VAT compatibility, Arabic RTL support, and pricing models side-by-side for Saudi Arabia and UAE businesses.",
  alternates: {
    canonical: "/compare",
  },
  openGraph: {
    title: "Compare Business Software Side-by-Side — Gulf SaaS Review",
    description:
      "Compare software features, ZATCA Phase 2 compliance, UAE VAT compatibility, Arabic RTL support, and pricing models side-by-side.",
    url: "/compare",
    images: [
      {
        url: "/articles/uae-einvoicing-digital.jpg",
        alt: "Compare Middle East Business Software",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Compare Business Software Side-by-Side",
    description:
      "Compare software features, ZATCA Phase 2 compliance, UAE VAT compatibility, Arabic RTL support, and pricing models side-by-side.",
  },
};

const comparePageSchema = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "Compare Business Software Side-by-Side",
  description:
    "Compare software features, ZATCA Phase 2 compliance, UAE VAT compatibility, Arabic RTL support, and pricing models side-by-side for Saudi Arabia and UAE businesses.",
  url: "https://gulfsaasreview.com/compare",
  publisher: {
    "@type": "Organization",
    name: "Gulf SaaS Review",
    url: "https://gulfsaasreview.com",
  },
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: "https://gulfsaasreview.com",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Compare",
      item: "https://gulfsaasreview.com/compare",
    },
  ],
};

export default function ComparePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(comparePageSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <Suspense
        fallback={
          <section className="bg-sand">
            <div className="wrap pt-10 pb-14 lg:pt-14 lg:pb-16">
              <span className="tag bg-paper text-terracotta-deep">Compare</span>
              <h1 className="display mt-5 text-[clamp(2.5rem,1.4rem+4vw,4.6rem)]">
                Put two or three products <span className="text-terracotta">side by side</span>.
              </h1>
              <p className="mt-6 text-ink-2">Loading the comparison table…</p>
            </div>
          </section>
        }
      >
        <CompareClient />
      </Suspense>
    </>
  );
}
