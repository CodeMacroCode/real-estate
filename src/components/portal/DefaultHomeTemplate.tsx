"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Building, MapPin, ChevronRight } from "lucide-react";
import { SanitizedPublicProperty } from "@/services/publicPortalService";
import { PropertyCard } from "@/components/property/PropertyCard";
import { PropertyInquiryModal } from "@/components/property/PropertyInquiryModal";
import { InteractiveFloorMapViewer } from "@/components/property/InteractiveFloorMapViewer";
import { SocialMediaShowcase } from "@/components/portal/SocialMediaShowcase";
import { formatPropertyListingPrice } from "@/lib/portalUtils";
import { normalizeSocialMediaUrls } from "@/lib/socialMediaUtils";
import { shouldHideResidentialSpecsSection } from "@/lib/propertyFormHelpers";

interface DefaultHomeTemplateProps {
  initialProperties: SanitizedPublicProperty[];
  agencyQuerySuffix: string;
  agencyName?: string;
  agencySlug?: string;
  adminId?: string;
  youtubeChannelUrl?: string;
}

export function DefaultHomeTemplate({
  initialProperties,
  agencyQuerySuffix,
  agencyName,
  agencySlug,
  adminId,
  youtubeChannelUrl,
}: DefaultHomeTemplateProps) {
  const [sortOrder, setSortOrder] = useState<string>("featured");
  const [inquiryProperty, setInquiryProperty] =
    useState<SanitizedPublicProperty | null>(null);

  const featuredItem = initialProperties[0];
  const floorPlanSample = featuredItem
    ? (featuredItem.media?.floorPlans && featuredItem.media.floorPlans.length > 0
        ? featuredItem.media.floorPlans.map((url, idx) => ({
            floorName:
              featuredItem.media.floorPlans!.length > 1
                ? `Floor Plan ${idx + 1}`
                : "Layout Blueprint",
            floorNumber: idx + 1,
            planImageUrl: url,
            roomTitle: featuredItem.title || "Property Blueprint",
            status: "Available",
            hotspots: [],
          }))
        : [
            {
              floorName: "Layout Blueprint",
              floorNumber: 1,
              planImageUrl: "",
              roomTitle: featuredItem.title || "Property Blueprint",
              status: "Available",
              hotspots: [],
            },
          ])
    : [];

  const sortedProperties = [...initialProperties].sort((a, b) => {
    const priceA =
      a.transactionType !== "Sale"
        ? a.pricing?.monthlyRent || 0
        : a.pricing?.price || 0;
    const priceB =
      b.transactionType !== "Sale"
        ? b.pricing?.monthlyRent || 0
        : b.pricing?.price || 0;
    if (sortOrder === "price_asc") return priceA - priceB;
    if (sortOrder === "price_desc") return priceB - priceA;
    if (sortOrder === "newest") {
      return (
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime()
      );
    }
    return 0;
  });

  const videoItems = initialProperties.flatMap((p) =>
    normalizeSocialMediaUrls(
      p.media?.socialMediaUrls,
      p.media?.socialMediaUrl,
    ).map((url, idx) => ({
      id: `${p.id}-social-${idx}`,
      title: p.title,
      subtitle: `${p.location?.city || ""}${p.propertyType ? ` • ${p.propertyType.replace(/_/g, " ")}` : ""}`,
      socialMediaUrl: url,
      fallbackImageUrl: p.media?.featuredImage || p.media?.images?.[0],
    })),
  );

  return (
    <>
      {/* 01 — Featured Listing */}
      {featuredItem && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-10">
          <div className="mb-6">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-brass block">
              01 &mdash; Featured Listing
            </span>
            <h2 className="font-serif text-2xl sm:text-[32px] font-bold text-ink-green mt-1">
              {featuredItem.title}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-card-white border-2 border-ink-green shadow-hard-brass p-6 flex flex-col md:flex-row gap-6">
              <div className="md:w-1/2 aspect-[4/3] bg-paper border border-line relative overflow-hidden flex items-center justify-center">
                {featuredItem.media?.featuredImage ? (
                  <img
                    src={featuredItem.media.featuredImage}
                    alt={featuredItem.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="p-6 text-center text-ink-green">
                    <Building
                      className="size-12 mx-auto text-brass"
                      strokeWidth={1.5}
                    />
                    <span className="text-xs font-bold uppercase tracking-wider block mt-2">
                      Master Layout
                    </span>
                  </div>
                )}
                <div className="absolute top-2 left-2 bg-ink-green text-paper text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 border border-brass">
                  {featuredItem.transactionType
                    ? `For ${featuredItem.transactionType}`
                    : "Featured"}
                </div>
              </div>

              <div className="md:w-1/2 flex flex-col justify-between">
                <div>
                  <div className="text-[10px] uppercase font-bold tracking-widest text-brass">
                    {featuredItem.propertyCategory} &bull;{" "}
                    {featuredItem.propertyType?.replace(/_/g, " ")}
                  </div>
                  <h3 className="font-serif text-2xl font-bold text-ink-green mt-1">
                    {featuredItem.title}
                  </h3>
                  <p className="text-xs text-muted-ink mt-1 flex items-center gap-1">
                    <MapPin className="size-3.5 text-brass" strokeWidth={1.5} />
                    <span>
                      {featuredItem.location?.address
                        ? `${featuredItem.location.address}, `
                        : ""}
                      {featuredItem.location?.city || ""}
                    </span>
                  </p>

                  <div className="mt-4 pt-3 border-t border-line">
                    <span className="text-[10px] uppercase tracking-wider font-bold text-muted-ink block">
                      Price / Rent
                    </span>
                    <div className="font-serif text-2xl font-bold text-brass mt-0.5">
                      {formatPropertyListingPrice({
                        transactionType: featuredItem.transactionType,
                        pricing: featuredItem.pricing,
                        areaUnit: featuredItem.areaDetails?.areaUnit,
                      })}
                    </div>
                    <div className="text-xs text-muted-ink mt-1">
                      ID: {featuredItem.propertyId} &bull;{" "}
                      {!shouldHideResidentialSpecsSection(
                        featuredItem.propertyType,
                      ) && featuredItem.residentialSpecs?.bedrooms
                        ? `${featuredItem.residentialSpecs.bedrooms} BHK`
                        : featuredItem.propertyType?.replace(/_/g, " ")}
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setInquiryProperty(featuredItem)}
                    className="py-2 px-4 bg-brass hover:bg-brass-hover text-paper text-xs font-bold uppercase tracking-wider border border-brass shadow-hard-green-sm transition-colors cursor-pointer"
                  >
                    Enquire now
                  </button>
                  <Link
                    href={`/portal-properties/${featuredItem.slug || featuredItem.id}${agencyQuerySuffix}`}
                    className="py-2 px-4 bg-card-white text-ink-green text-xs font-bold uppercase tracking-wider border border-ink-green hover:bg-paper transition-colors"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col gap-4">
              {initialProperties.slice(1, 3).map((sideItem) => (
                <div
                  key={sideItem.id}
                  className="bg-card-white border border-line p-4 hover:border-ink-green transition-colors flex flex-col justify-between"
                >
                  <div>
                    <span className="text-[9px] uppercase font-bold tracking-widest text-brass block">
                      {sideItem.propertyCategory} &bull; For{" "}
                      {sideItem.transactionType}
                    </span>
                    <h4 className="font-serif text-base font-bold text-ink-green mt-1 line-clamp-1">
                      {sideItem.title}
                    </h4>
                    <p className="text-xs text-muted-ink mt-0.5 line-clamp-1">
                      {sideItem.location?.address || sideItem.location?.city}
                    </p>
                    <div className="font-serif text-base font-bold text-brass mt-2">
                      {formatPropertyListingPrice({
                        transactionType: sideItem.transactionType,
                        pricing: sideItem.pricing,
                        areaUnit: sideItem.areaDetails?.areaUnit,
                      })}
                    </div>
                  </div>
                  <Link
                    href={`/portal-properties/${sideItem.slug || sideItem.id}${agencyQuerySuffix}`}
                    className="mt-3 text-xs font-bold uppercase tracking-wider text-ink-green hover:text-brass flex items-center gap-1"
                  >
                    <span>Inspect inventory</span>
                    <ChevronRight className="size-3" />
                  </Link>
                </div>
              ))}
              {initialProperties.length <= 1 && (
                <div className="bg-card-white border border-line p-5 text-center text-muted-ink flex flex-col items-center justify-center h-full">
                  <Building
                    className="size-8 text-brass mb-2"
                    strokeWidth={1.5}
                  />
                  <p className="text-xs font-semibold">
                    Verified Agency Portfolio
                  </p>
                  <p className="text-[11px] mt-1 text-muted-ink">
                    All listings presented directly by{" "}
                    {agencyName || "accredited agency"}.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Blueprint divider */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-14">
        <div className="blueprint-divider" />
      </div>

      {/* 02 — Curated Property Register */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-10">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 pb-2 border-b border-line">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-brass block">
              02 &mdash; Latest Verified Listings
            </span>
            <h2 className="font-serif text-2xl sm:text-[32px] font-bold text-ink-green mt-1">
              Curated Property Register
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-ink">
              Sort By:
            </label>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="bg-card-white px-3 py-1.5 text-xs font-semibold text-ink border border-line focus:border-ink-green focus:outline-none"
            >
              <option value="featured">Featured First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Latest Enrolled</option>
            </select>
          </div>
        </div>

        {sortedProperties.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sortedProperties.map((prop) => (
              <PropertyCard
                key={prop.id}
                property={prop}
                agencySlug={agencySlug}
                onEnquireClick={(p) => setInquiryProperty(p)}
              />
            ))}
          </div>
        ) : (
          <div className="p-12 text-center bg-card-white border-2 border-dashed border-line">
            <Building
              className="size-12 mx-auto text-brass mb-3"
              strokeWidth={1.5}
            />
            <h3 className="font-serif text-lg font-bold text-ink-green">
              No verified listings available yet
            </h3>
          </div>
        )}
      </section>

      {/* Blueprint divider */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-14">
        <div className="blueprint-divider" />
      </div>

      {/* 03 — Architectural Blueprint & Technical Verification */}
      {featuredItem && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7">
              <InteractiveFloorMapViewer
                floorPlans={floorPlanSample}
                defaultPropertyTitle={featuredItem.title}
                propertyCategory={featuredItem.propertyCategory}
                propertyType={featuredItem.propertyType}
                carpetArea={featuredItem.areaDetails?.carpetArea || 1200}
                areaUnit={featuredItem.areaDetails?.areaUnit || "Sq. Ft."}
                bedrooms={featuredItem.residentialSpecs?.bedrooms}
                bathrooms={featuredItem.residentialSpecs?.bathrooms}
                furnishing={featuredItem.residentialSpecs?.furnishing}
                facing={featuredItem.residentialSpecs?.facing || "East"}
                city={featuredItem.location?.city || ""}
                address={featuredItem.location?.address}
                amenities={featuredItem.amenities || []}
                propertyImages={featuredItem.media?.images || []}
              />
            </div>

            <div className="lg:col-span-5 space-y-6 pt-2">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-brass block">
                  03 &mdash; Technical Verification
                </span>
                <h2 className="font-serif text-2xl sm:text-[32px] font-bold text-ink-green mt-1">
                  Interactive floor plans and unit details
                </h2>
                <p className="text-xs sm:text-sm text-body-muted mt-3 leading-relaxed">
                  Scrutinize exact carpet dimensions, room orientation, and
                  structural line plans before reserving a physical site visit.
                </p>
              </div>

              <div className="space-y-4">
                {[
                  {
                    step: "01",
                    title: "Search & Filter",
                    desc: "Filter by localities, carpet area thresholds, and verified RERA numbers.",
                  },
                  {
                    step: "02",
                    title: "Inspect Blueprint",
                    desc: "Review unit elevations, aspects, and layout diagrams on the interactive viewer.",
                  },
                  {
                    step: "03",
                    title: "Enquire & Visit",
                    desc: "Register a direct inspection request with accredited agency representatives.",
                  },
                ].map((s) => (
                  <div
                    key={s.step}
                    className="flex items-start gap-4 p-3 bg-card-white border border-line"
                  >
                    <div className="size-[44px] bg-paper border border-ink-green text-ink-green font-serif text-xl font-bold flex items-center justify-center shrink-0">
                      {s.step}
                    </div>
                    <div>
                      <h4 className="font-serif text-sm font-bold text-ink-green">
                        {s.title}
                      </h4>
                      <p className="text-xs text-muted-ink mt-0.5">{s.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Video Walkthroughs */}
      <SocialMediaShowcase
        items={videoItems}
        channelUrl={youtubeChannelUrl}
      />

      {/* Inquiry Modal */}
      <PropertyInquiryModal
        isOpen={Boolean(inquiryProperty)}
        onClose={() => setInquiryProperty(null)}
        property={
          inquiryProperty
            ? {
                id: inquiryProperty.id,
                title: inquiryProperty.title,
                propertyId: inquiryProperty.propertyId || "PROP",
                location: inquiryProperty.location,
                brochureUrl: inquiryProperty.media?.brochureUrl,
              }
            : null
        }
        adminId={adminId}
      />
    </>
  );
}
