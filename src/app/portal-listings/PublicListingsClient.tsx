"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { appendTenantQuery } from "@/lib/portalUtils";
import {
  Building,
  Search,
  MapPin,
  SlidersHorizontal,
  RotateCcw,
} from "lucide-react";
import { SanitizedPublicProperty } from "@/services/publicPortalService";
import { PropertyCard } from "@/components/property/PropertyCard";
import { PropertyInquiryModal } from "@/components/property/PropertyInquiryModal";

interface PublicListingsClientProps {
  initialProperties: SanitizedPublicProperty[];
  initialPagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
  topLocations: string[];
  searchParams: Record<string, string | undefined>;
  agencyBranding?: {
    adminId: string;
    agencyName: string;
    agencySlug: string;
    settings?: any;
  } | null;
}

const TRANSACTION_TABS = [
  { label: "All Properties", value: "" },
  { label: "For Sale", value: "Sale" },
  { label: "For Rent", value: "Rent" },
  { label: "For Lease", value: "Lease" },
];

export function PublicListingsClient({
  initialProperties,
  initialPagination,
  topLocations,
  searchParams,
  agencyBranding,
}: PublicListingsClientProps) {
  const router = useRouter();

  const [search, setSearch] = useState(searchParams.search || "");
  const [transactionType, setTransactionType] = useState(
    searchParams.transactionType || "",
  );
  const [category, setCategory] = useState(searchParams.category || "");
  const [city, setCity] = useState(
    searchParams.city || searchParams.locality || "",
  );
  const [bedrooms, setBedrooms] = useState(searchParams.bedrooms || "");
  const [sort, setSort] = useState(searchParams.sort || "featured");
  const [inquiryProperty, setInquiryProperty] =
    useState<SanitizedPublicProperty | null>(null);

  const activeAgencySlug = agencyBranding?.agencySlug || searchParams.agency;
  const activeAdminId = agencyBranding?.adminId || searchParams.adminId;

  const cityOptions = Array.from(
    new Set(
      [
        ...topLocations.map((loc) => loc?.trim()).filter(Boolean),
        ...initialProperties
          .map((p) => p.location?.city?.trim())
          .filter(Boolean),
        city.trim(),
      ].filter((c): c is string => Boolean(c)),
    ),
  );

  const applyFilters = (overrides: Record<string, string | undefined> = {}) => {
    const query = new URLSearchParams();
    const nextSearch =
      overrides.search !== undefined ? overrides.search : search;
    const nextTx =
      overrides.transactionType !== undefined
        ? overrides.transactionType
        : transactionType;
    const nextCat =
      overrides.category !== undefined ? overrides.category : category;
    const nextCity = overrides.city !== undefined ? overrides.city : city;
    const nextBhk =
      overrides.bedrooms !== undefined ? overrides.bedrooms : bedrooms;
    const nextSort = overrides.sort !== undefined ? overrides.sort : sort;
    const nextPage = overrides.page;

    if (nextSearch) query.set("search", nextSearch);
    if (nextTx) query.set("transactionType", nextTx);
    if (nextCat) query.set("category", nextCat);
    if (nextCity) query.set("city", nextCity);
    if (nextBhk) query.set("bedrooms", nextBhk);
    if (nextSort) query.set("sort", nextSort);
    if (nextPage) query.set("page", nextPage);
    if (activeAgencySlug) query.set("agency", activeAgencySlug);
    else if (activeAdminId) query.set("adminId", activeAdminId);

    router.push(`/portal-listings?${query.toString()}`);
  };

  const handleReset = () => {
    setSearch("");
    setTransactionType("");
    setCategory("");
    setCity("");
    setBedrooms("");
    setSort("featured");
    applyFilters({
      search: "",
      transactionType: "",
      category: "",
      city: "",
      bedrooms: "",
      sort: "featured",
      page: undefined,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header Banner */}
      <div className="bg-ink-green text-paper p-8 sm:p-10 border-2 border-brass shadow-hard-brass">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3">
            <span className="text-xs uppercase font-bold tracking-[0.14em] text-brass block">
              Verified Property Directory &bull; Buy, Rent &amp; Lease
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-paper">
              {agencyBranding
                ? `${agencyBranding.agencyName} Properties`
                : "All Verified Properties"}
            </h1>
            <p className="text-sm text-line/80 max-w-2xl leading-relaxed">
              Explore residential homes, commercial spaces, and plots for sale,
              rent, or lease. Filter by city, category, and configuration.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="px-4 py-2 text-xs font-bold uppercase tracking-wider bg-brass text-paper border border-brass">
              Properties Directory
            </span>
            <Link
              href={appendTenantQuery("/portal-projects", {
                agency: activeAgencySlug,
                adminId: activeAdminId,
              })}
              className="px-4 py-2 text-xs font-bold uppercase tracking-wider bg-card-white text-ink-green border border-line hover:border-ink-green"
            >
              Projects Register
            </Link>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-card-white border border-line p-5 space-y-4 shadow-xs">
        {/* Transaction Type Tabs (All / Sale / Rent / Lease) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
          <div className="flex flex-wrap items-center gap-2">
            {TRANSACTION_TABS.map((tab) => {
              const isActive =
                transactionType.toLowerCase() === tab.value.toLowerCase();
              return (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => {
                    setTransactionType(tab.value);
                    applyFilters({ transactionType: tab.value, page: undefined });
                  }}
                  className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                    isActive
                      ? "bg-ink-green text-paper border-ink-green"
                      : "bg-paper text-ink-green border-line hover:border-ink-green"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="text-xs font-semibold text-muted-ink">
            Showing {initialProperties.length} of {initialPagination.total}{" "}
            properties
          </div>
        </div>

        {/* Search + City + Category + Bedrooms + Sort */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyFilters({ page: undefined });
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
        >
          <div className="lg:col-span-2">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-ink mb-1">
              Search Keyword
            </label>
            <div className="relative">
              <Search className="size-4 text-muted-ink absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Title, locality, landmark..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-paper border border-line focus:border-ink-green focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-ink mb-1">
              Location / City
            </label>
            <div className="relative">
              <MapPin className="size-3.5 text-brass absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  applyFilters({ city: e.target.value, page: undefined });
                }}
                className="w-full pl-8 pr-2 py-2 text-xs bg-paper border border-line focus:border-ink-green focus:outline-none"
              >
                <option value="">All Cities</option>
                {cityOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-ink mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                applyFilters({ category: e.target.value, page: undefined });
              }}
              className="w-full px-2.5 py-2 text-xs bg-paper border border-line focus:border-ink-green focus:outline-none"
            >
              <option value="">All Categories</option>
              <option value="Residential">Residential</option>
              <option value="Commercial">Commercial</option>
              <option value="Plot">Plot / Land</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-ink mb-1">
              Bedrooms / Sort
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <select
                value={bedrooms}
                onChange={(e) => {
                  setBedrooms(e.target.value);
                  applyFilters({ bedrooms: e.target.value, page: undefined });
                }}
                className="w-full px-2 py-2 text-xs bg-paper border border-line focus:border-ink-green focus:outline-none"
              >
                <option value="">BHK</option>
                <option value="1">1 BHK</option>
                <option value="2">2 BHK</option>
                <option value="3">3 BHK</option>
                <option value="4">4+ BHK</option>
              </select>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  applyFilters({ sort: e.target.value, page: undefined });
                }}
                className="w-full px-2 py-2 text-xs bg-paper border border-line focus:border-ink-green focus:outline-none"
              >
                <option value="featured">Featured</option>
                <option value="price_asc">Price ↑</option>
                <option value="price_desc">Price ↓</option>
                <option value="newest">Newest</option>
              </select>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2 px-3 bg-brass hover:bg-brass-hover text-paper text-xs font-bold uppercase tracking-wider border border-brass transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <SlidersHorizontal className="size-3.5" />
              <span>Filter</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Reset Filters"
              className="py-2 px-2.5 bg-paper hover:bg-card-white text-ink-green border border-line hover:border-ink-green transition-colors cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
            </button>
          </div>
        </form>
      </div>

      {/* Results Grid */}
      {initialProperties.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {initialProperties.map((prop) => (
            <PropertyCard
              key={prop.id}
              property={prop}
              agencySlug={activeAgencySlug}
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
            No properties match your selected filters
          </h3>
          <p className="text-xs text-muted-ink mt-1">
            Try changing the transaction type (Sale / Rent / Lease) or city
            filter.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-4 px-4 py-2 bg-ink-green text-paper text-xs font-bold uppercase tracking-wider border border-ink-green cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      )}

      {/* Pagination */}
      {initialPagination.totalPages > 1 && (
        <div className="pt-4 border-t border-line flex items-center justify-between text-xs text-muted-ink">
          <span>
            Page {initialPagination.page} of {initialPagination.totalPages}{" "}
            &bull; Total {initialPagination.total} listings
          </span>
          <div className="flex gap-2">
            {initialPagination.page > 1 && (
              <button
                type="button"
                onClick={() =>
                  applyFilters({ page: String(initialPagination.page - 1) })
                }
                className="px-3 py-1.5 bg-card-white border border-line hover:border-ink-green font-bold text-ink cursor-pointer"
              >
                Previous
              </button>
            )}
            {initialPagination.hasMore && (
              <button
                type="button"
                onClick={() =>
                  applyFilters({ page: String(initialPagination.page + 1) })
                }
                className="px-3 py-1.5 bg-card-white border border-line hover:border-ink-green font-bold text-ink cursor-pointer"
              >
                Next
              </button>
            )}
          </div>
        </div>
      )}

      {/* Inquiry Modal */}
      <PropertyInquiryModal
        isOpen={Boolean(inquiryProperty)}
        onClose={() => setInquiryProperty(null)}
        property={
          inquiryProperty
            ? {
                id: inquiryProperty.id,
                title: inquiryProperty.title,
                propertyId: inquiryProperty.propertyId || "PROP-NAG",
                location: inquiryProperty.location,
                brochureUrl: inquiryProperty.media?.brochureUrl,
              }
            : null
        }
        adminId={activeAdminId}
      />
    </div>
  );
}
