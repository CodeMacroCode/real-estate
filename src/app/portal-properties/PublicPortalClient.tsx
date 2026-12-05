"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Search,
  MapPin,
  Building,
  ShieldCheck,
  SlidersHorizontal,
  ExternalLink,
  Newspaper,
} from "lucide-react";
import {
  SanitizedPublicProperty,
  SanitizedPublicProject,
} from "@/services/publicPortalService";
import { SocialMediaShowcase } from "@/components/portal/SocialMediaShowcase";
import { DefaultHomeTemplate } from "@/components/portal/DefaultHomeTemplate";
import { FadeUp } from "@/components/motion";
import {
  HERO_WHITE_GLASS_STYLE,
  getHeroCoverImageOpacity,
  getHeroCoverRatioOption,
  isHeroLightGlassMode,
} from "@/lib/websiteHero";
import {
  extractYouTubeVideoId,
  getInstagramEmbedUrl,
  getSocialPlatformLabel,
  normalizeSocialMediaUrls,
} from "@/lib/socialMediaUtils";

interface PublicPortalClientProps {
  initialProperties: SanitizedPublicProperty[];
  initialProjects?: SanitizedPublicProject[];
  initialPagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
  searchParams: Record<string, string | undefined>;
  agencyBranding?: {
    adminId: string;
    agencyName: string;
    agencySlug: string;
    customDomain?: string;
    settings?: any;
  } | null;
}

export default function PublicPortalClient({
  initialProperties,
  initialProjects = [],
  searchParams,
  agencyBranding,
}: PublicPortalClientProps) {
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
  const [budget, setBudget] = useState(searchParams.maxPrice || "");
  const [sort] = useState(searchParams.sort || "featured");
  const [selectedProjectCity, setSelectedProjectCity] = useState<string>("All");
  const [selectedPropertyCity, setSelectedPropertyCity] =
    useState<string>("All");

  const activeAgencySlug = agencyBranding?.agencySlug || searchParams.agency;
  const activeAdminId = agencyBranding?.adminId || searchParams.adminId;
  const tenant = { agency: activeAgencySlug, adminId: activeAdminId };

  const applyQuery = (overrides: Record<string, string | undefined> = {}) => {
    const query = new URLSearchParams();
    const currentSearch =
      overrides.search !== undefined ? overrides.search : search;
    const currentTx =
      overrides.transactionType !== undefined
        ? overrides.transactionType
        : transactionType;
    const currentCat =
      overrides.category !== undefined ? overrides.category : category;
    const currentCity = overrides.city !== undefined ? overrides.city : city;
    const currentBhk =
      overrides.bedrooms !== undefined ? overrides.bedrooms : bedrooms;
    const currentBudget =
      overrides.budget !== undefined ? overrides.budget : budget;
    const currentSort = overrides.sort !== undefined ? overrides.sort : sort;

    if (currentSearch) query.set("search", currentSearch);
    if (currentTx) query.set("transactionType", currentTx);
    if (currentCat) query.set("category", currentCat);
    if (currentCity) query.set("city", currentCity);
    if (currentBhk) query.set("bedrooms", currentBhk);
    if (currentBudget) query.set("maxPrice", currentBudget);
    if (currentSort) query.set("sort", currentSort);
    if (activeAgencySlug) query.set("agency", activeAgencySlug);
    else if (activeAdminId) query.set("adminId", activeAdminId);

    router.push(`/portal-listings?${query.toString()}`);
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyQuery();
  };

  const agencyQuerySuffix = activeAgencySlug
    ? `?agency=${encodeURIComponent(activeAgencySlug)}`
    : activeAdminId
      ? `?adminId=${encodeURIComponent(activeAdminId)}`
      : "";

  const getTopCities = <T extends { location?: { city?: string } }>(
    items: T[],
  ): string[] => {
    const counts = new Map<string, { label: string; count: number }>();
    for (const item of items) {
      const cityName = item.location?.city?.trim();
      if (!cityName) continue;
      const key = cityName.toLowerCase();
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { label: cityName, count: 1 });
      }
    }
    return Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
      .map((entry) => entry.label);
  };

  const propertyCities = getTopCities(initialProperties);

  const filteredProperties =
    selectedPropertyCity === "All"
      ? initialProperties
      : initialProperties.filter(
          (p) =>
            (p.location?.city?.trim() || "").toLowerCase() ===
            selectedPropertyCity.toLowerCase(),
        );

  const visibleProperties = filteredProperties.slice(0, 5);

  const projectCities = getTopCities(initialProjects);

  const filteredProjects =
    selectedProjectCity === "All"
      ? initialProjects
      : initialProjects.filter(
          (p) =>
            (p.location?.city?.trim() || "").toLowerCase() ===
            selectedProjectCity.toLowerCase(),
        );

  const propertyVideoItems = initialProperties.flatMap((p) =>
    normalizeSocialMediaUrls(
      p.media?.socialMediaUrls,
      p.media?.socialMediaUrl,
    ).map((url, idx) => ({
      id: `prop-${p.id}-social-${idx}`,
      title: p.title,
      subtitle: `${p.location?.city || ""}${p.propertyType ? ` • ${p.propertyType.replace(/_/g, " ")}` : ""}`,
      socialMediaUrl: url,
      fallbackImageUrl: p.media?.featuredImage || p.media?.images?.[0],
    })),
  );

  const projectVideoItems = initialProjects.flatMap((proj) =>
    normalizeSocialMediaUrls(
      proj.media?.socialMediaUrls,
      proj.media?.socialMediaUrl,
    ).map((url, idx) => ({
      id: `proj-${proj.id}-social-${idx}`,
      title: proj.name,
      subtitle: `${proj.location?.city || ""}${proj.developerName ? ` • ${proj.developerName}` : ""}`,
      socialMediaUrl: url,
      fallbackImageUrl: proj.media?.coverImage || proj.media?.images?.[0],
    })),
  );

  const topFiveVideoItems: typeof propertyVideoItems = [];
  const maxLen = Math.max(propertyVideoItems.length, projectVideoItems.length);
  for (let i = 0; i < maxLen && topFiveVideoItems.length < 5; i++) {
    if (i < propertyVideoItems.length && topFiveVideoItems.length < 5) {
      topFiveVideoItems.push(propertyVideoItems[i]);
    }
    if (i < projectVideoItems.length && topFiveVideoItems.length < 5) {
      topFiveVideoItems.push(projectVideoItems[i]);
    }
  }

  const rawYoutubeUrl =
    agencyBranding?.settings?.socialLinks?.youtube?.trim() || "";
  const youtubeChannelUrl = rawYoutubeUrl
    ? /^https?:\/\//i.test(rawYoutubeUrl)
      ? rawYoutubeUrl
      : `https://${rawYoutubeUrl}`
    : "";

  const newsItems = Array.isArray(agencyBranding?.settings?.newsItems)
    ? (agencyBranding.settings.newsItems as Array<{
        title?: string;
        category?: string;
        url?: string;
      }>)
        .filter(
          (item) =>
            Boolean(item?.url?.trim()) &&
            /^https?:\/\//i.test(item.url!.trim()),
        )
        .slice(0, 5)
    : [];

  const heroSettings = agencyBranding?.settings?.hero;
  const heroCoverUrl = heroSettings?.coverImageUrl?.trim() || "";
  const heroRatio = getHeroCoverRatioOption(heroSettings?.coverAspectRatio);
  const heroImageOpacity = getHeroCoverImageOpacity(
    heroSettings?.coverImageOpacity,
  );
  const isLightGlass = Boolean(heroCoverUrl) && isHeroLightGlassMode(heroImageOpacity);

  return (
    <div className="min-h-screen bg-paper pb-20">
      {/* 3. Hero (solid ink-green background or frosted white-glass custom cover banner) */}
      <section
        className={`relative w-full overflow-hidden pt-12 pb-24 border-b-2 border-brass ${
          heroCoverUrl ? "text-slate-900" : "bg-ink-green text-paper"
        } ${
          heroCoverUrl && heroRatio.sectionAspectClass
            ? `${heroRatio.sectionAspectClass} flex items-center min-h-[380px]`
            : ""
        }`}
        style={heroCoverUrl ? HERO_WHITE_GLASS_STYLE : undefined}
      >
        {heroCoverUrl && (
          <img
            src={heroCoverUrl}
            alt={
              agencyBranding?.agencyName
                ? `${agencyBranding.agencyName} Cover Banner`
                : "Agency Cover Banner"
            }
            className="absolute inset-0 w-full h-full object-cover object-center"
            style={{ opacity: heroImageOpacity }}
          />
        )}
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            {heroSettings?.eyebrowText?.trim() && (
              <span
                className={`text-xs uppercase tracking-[0.14em] font-bold block ${
                  isLightGlass ? "text-amber-800" : "text-brass"
                }`}
              >
                {heroSettings.eyebrowText.trim()}
              </span>
            )}
            {heroSettings?.headline?.trim() && (
              <h1
                className={`font-serif text-3xl sm:text-4xl lg:text-[52px] font-bold leading-[1.15] tracking-tight ${
                  isLightGlass
                    ? "text-slate-900"
                    : heroCoverUrl
                      ? "text-paper drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
                      : "text-paper"
                }`}
              >
                {heroSettings.headline.trim()}
              </h1>
            )}
            {heroSettings?.subheadline?.trim() && (
              <p
                className={`text-sm sm:text-base leading-relaxed max-w-xl ${
                  isLightGlass
                    ? "text-slate-800"
                    : heroCoverUrl
                      ? "text-paper drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]"
                      : "text-paper opacity-90"
                }`}
              >
                {heroSettings.subheadline.trim()}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 4. Search panel overlapping the hero bottom (margin-top -72px) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 sm:-mt-20 relative z-20">
        <div className="bg-card-white border-2 border-ink-green shadow-hard-brass p-6 sm:p-7">
          {/* Tab row on top (All / Buy / Rent / Lease / Projects; active tab = solid green with white text) */}
          <div className="flex items-center gap-1 border-b border-line pb-4 mb-6 overflow-x-auto">
            {[
              { id: "", label: "All" },
              { id: "Sale", label: "Buy" },
              { id: "Rent", label: "Rent" },
              { id: "Lease", label: "Commercial Lease" },
              { id: "Projects", label: "Projects" },
            ].map((tab) => {
              const isActive =
                tab.id === "Projects" ? false : transactionType === tab.id;
              return (
                <button
                  key={tab.id || "ALL"}
                  type="button"
                  onClick={() => {
                    if (tab.id === "Projects") {
                      const q = new URLSearchParams();
                      if (activeAgencySlug) q.set("agency", activeAgencySlug);
                      else if (activeAdminId) q.set("adminId", activeAdminId);
                      router.push(`/portal-projects?${q.toString()}`);
                    } else {
                      setTransactionType(tab.id);
                      applyQuery({ transactionType: tab.id });
                    }
                  }}
                  className={`relative px-5 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                    isActive
                      ? "bg-ink-green text-paper border border-ink-green"
                      : "text-ink hover:text-ink-green hover:bg-paper"
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <motion.div
                      layoutId="searchTabUnderline"
                      className="absolute -bottom-[17px] left-0 right-0 h-[3px] bg-brass"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Search Inputs (UNDERLINE-only inputs: 2px green bottom border, small uppercase labels) */}
          <form
            onSubmit={handleFilterSubmit}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 items-end"
          >
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-muted-ink mb-1">
                Search Term
              </label>
              <input
                type="text"
                placeholder="Locality, Landmark or Title..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-paper px-3 py-2 text-sm text-ink border-b-2 border-ink-green focus:border-brass focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-muted-ink mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-paper px-3 py-2 text-sm text-ink border-b-2 border-ink-green focus:border-brass focus:outline-none cursor-pointer"
              >
                <option value="">All Typologies</option>
                <option value="Residential">
                  Residential Flats &amp; Villas
                </option>
                <option value="Commercial">
                  Commercial Offices &amp; Shops
                </option>
                <option value="Land">Sanctioned Plots / NA Land</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-muted-ink mb-1">
                Bedrooms
              </label>
              <select
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
                className="w-full bg-paper px-3 py-2 text-sm text-ink border-b-2 border-ink-green focus:border-brass focus:outline-none cursor-pointer"
              >
                <option value="">Any Configuration</option>
                <option value="1">1 BHK</option>
                <option value="2">2 BHK</option>
                <option value="3">3 BHK</option>
                <option value="4">4+ BHK Penthouses</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-muted-ink mb-1">
                Max Budget
              </label>
              <select
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full bg-paper px-3 py-2 text-sm text-ink border-b-2 border-ink-green focus:border-brass focus:outline-none cursor-pointer"
              >
                <option value="">Any Budget</option>
                <option value="3000000">Up to ₹ 30 Lakh</option>
                <option value="5000000">Up to ₹ 50 Lakh</option>
                <option value="10000000">Up to ₹ 1.00 Crore</option>
                <option value="25000000">Up to ₹ 2.50 Crore</option>
              </select>
            </div>

            <div>
              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-brass hover:bg-brass-hover text-paper text-xs font-bold uppercase tracking-wider border border-brass shadow-hard-green-sm transition-colors flex items-center justify-center gap-2"
              >
                <Search className="size-4" strokeWidth={2} />
                <span>Search Portal</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Blueprint divider */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-14">
        <div className="blueprint-divider" />
      </div>

      {agencyBranding?.settings?.homeTemplate !== "template1" ? (
        <DefaultHomeTemplate
          initialProperties={initialProperties}
          agencyQuerySuffix={agencyQuerySuffix}
          agencyName={agencyBranding?.agencyName}
          agencySlug={activeAgencySlug}
          adminId={activeAdminId}
          youtubeChannelUrl={youtubeChannelUrl}
        />
      ) : (
        <>
          {/* 6. New Projects (Centered header, city filter pills, 5-col rounded cards) */}
      {initialProjects.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-12">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-green">
              New Projects
            </h2>
            <div className="w-10 h-[3px] bg-brass mx-auto my-3 rounded-full" />
            <p className="text-xs sm:text-sm italic text-muted-ink">
              Discover Your Dream Home With Latest Projects.
            </p>

            {projectCities.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2.5 mt-5">
                {projectCities.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSelectedProjectCity("All")}
                    className={`px-5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                      selectedProjectCity === "All"
                        ? "bg-brass text-paper border-brass shadow-xs"
                        : "bg-card-white text-ink-green border-brass/50 hover:border-brass"
                    }`}
                  >
                    All
                  </button>
                )}
                {projectCities.map((cityName) => {
                  const isActive =
                    projectCities.length === 1 ||
                    selectedProjectCity.toLowerCase() ===
                      cityName.toLowerCase();
                  return (
                    <button
                      key={cityName}
                      type="button"
                      onClick={() => setSelectedProjectCity(cityName)}
                      className={`px-5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                        isActive
                          ? "bg-brass text-paper border-brass shadow-xs"
                          : "bg-card-white text-ink-green border-brass/50 hover:border-brass"
                      }`}
                    >
                      {cityName}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {filteredProjects.slice(0, 5).map((proj) => {
              const coverImg =
                proj.media?.coverImage || proj.media?.images?.[0] || "";
              const projUrl = `/portal-projects/${proj.slug || proj.id}${agencyQuerySuffix}`;
              const badgeLabel =
                proj.projectType?.replace(/_/g, " ") ||
                proj.constructionStatus?.replace(/_/g, " ") ||
                "Project";
              return (
                <Link
                  key={proj.id}
                  href={projUrl}
                  className="group bg-card-white rounded-xl border border-line/80 shadow-xs hover:shadow-md hover:border-brass/60 transition-all overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/10] bg-paper relative overflow-hidden flex items-center justify-center">
                    {coverImg ? (
                      <img
                        src={coverImg}
                        alt={proj.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <Building
                        className="size-10 text-brass"
                        strokeWidth={1.5}
                      />
                    )}
                    <span className="absolute top-3 left-3 bg-brass text-paper text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow-xs">
                      {badgeLabel}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <h3 className="font-serif text-base font-bold text-ink-green line-clamp-1 group-hover:text-brass transition-colors">
                        {proj.name}
                      </h3>
                      <p className="text-xs text-muted-ink mt-1 flex items-center gap-1.5 line-clamp-1">
                        <MapPin
                          className="size-3.5 text-brass shrink-0"
                          strokeWidth={1.5}
                        />
                        <span>
                          {proj.location?.address
                            ? `${proj.location.address}, `
                            : ""}
                          {proj.location?.city || ""}
                        </span>
                      </p>
                    </div>

                    <span className="text-xs font-semibold text-brass group-hover:text-ink-green inline-flex items-center gap-1 transition-colors">
                      Read More &rarr;
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="flex justify-end pt-6">
            <Link
              href={`/portal-projects${agencyQuerySuffix}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brass hover:bg-brass-hover text-paper text-xs font-bold transition-colors shadow-sm"
            >
              <span>See More</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </section>
      )}

      {/* Top 5 Properties (Matching New Projects centered header, city pills, rounded cards) */}
      {initialProperties.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-12">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-green">
              Top 5 Properties
            </h2>
            <div className="w-10 h-[3px] bg-brass mx-auto my-3 rounded-full" />
            <p className="text-xs sm:text-sm italic text-muted-ink">
              Handpicked Verified Homes &amp; Investment Properties.
            </p>

            {propertyCities.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2.5 mt-5">
                {propertyCities.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSelectedPropertyCity("All")}
                    className={`px-5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                      selectedPropertyCity === "All"
                        ? "bg-brass text-paper border-brass shadow-xs"
                        : "bg-card-white text-ink-green border-brass/50 hover:border-brass"
                    }`}
                  >
                    All
                  </button>
                )}
                {propertyCities.map((cityName) => {
                  const isActive =
                    propertyCities.length === 1 ||
                    selectedPropertyCity.toLowerCase() ===
                      cityName.toLowerCase();
                  return (
                    <button
                      key={cityName}
                      type="button"
                      onClick={() => setSelectedPropertyCity(cityName)}
                      className={`px-5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                        isActive
                          ? "bg-brass text-paper border-brass shadow-xs"
                          : "bg-card-white text-ink-green border-brass/50 hover:border-brass"
                      }`}
                    >
                      {cityName}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {visibleProperties.map((prop) => {
              const coverImg =
                prop.media?.featuredImage || prop.media?.images?.[0] || "";
              const propUrl = `/portal-properties/${prop.slug || prop.id}${agencyQuerySuffix}`;
              const badgeLabel =
                prop.propertyType?.replace(/_/g, " ") ||
                prop.propertyCategory ||
                "Property";
              return (
                <Link
                  key={`top5-${prop.id}`}
                  href={propUrl}
                  className="group bg-card-white rounded-xl border border-line/80 shadow-xs hover:shadow-md hover:border-brass/60 transition-all overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/10] bg-paper relative overflow-hidden flex items-center justify-center">
                    {coverImg ? (
                      <img
                        src={coverImg}
                        alt={prop.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <Building
                        className="size-10 text-brass"
                        strokeWidth={1.5}
                      />
                    )}
                    <span className="absolute top-3 left-3 bg-brass text-paper text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow-xs">
                      {badgeLabel}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <h3 className="font-serif text-base font-bold text-ink-green line-clamp-1 group-hover:text-brass transition-colors">
                        {prop.title}
                      </h3>
                      <p className="text-xs text-muted-ink mt-1 flex items-center gap-1.5 line-clamp-1">
                        <MapPin
                          className="size-3.5 text-brass shrink-0"
                          strokeWidth={1.5}
                        />
                        <span>
                          {prop.location?.address
                            ? `${prop.location.address}, `
                            : ""}
                          {prop.location?.city || ""}
                        </span>
                      </p>
                    </div>

                    <span className="text-xs font-semibold text-brass group-hover:text-ink-green inline-flex items-center gap-1 transition-colors">
                      Read More &rarr;
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="flex justify-end pt-6">
            <Link
              href={`/portal-listings${agencyQuerySuffix}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brass hover:bg-brass-hover text-paper text-xs font-bold transition-colors shadow-sm"
            >
              <span>See More</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </section>
      )}

      {/* Blueprint divider */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-14">
        <div className="blueprint-divider" />
      </div>

      {/* Property & New Projects Video Showcase (Top 5 balanced from Properties & Projects) */}
      <SocialMediaShowcase
        items={topFiveVideoItems}
        channelUrl={youtubeChannelUrl}
        eyebrow="Video Walkthroughs From Our Site"
        heading="Property & New Projects"
        columns={5}
      />

      {/* Real Estate News in 60 Seconds (Managed from Website Customizer) */}
      {newsItems.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-2 border-b border-line">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-brass inline-flex items-center gap-1.5">
                <Newspaper className="size-3.5" />
                Quick Market Briefings
              </span>
              <h2 className="font-serif text-2xl sm:text-[32px] font-bold text-ink-green mt-1">
                Real Estate News in 60 Seconds
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 items-stretch">
            {newsItems.map((news, idx) => {
              const rawUrl = news.url!.trim();
              const ytId = extractYouTubeVideoId(rawUrl);
              const instaEmbedUrl = getInstagramEmbedUrl(rawUrl);
              const platformLabel = getSocialPlatformLabel(rawUrl);
              const iframeSrc = ytId
                ? `https://www.youtube.com/embed/${ytId}?rel=0`
                : instaEmbedUrl;

              return (
                <div
                  key={`news-60s-${idx}`}
                  className="bg-card-white border border-line hover:border-ink-green transition-colors flex flex-col h-full overflow-hidden"
                >
                  {iframeSrc ? (
                    <div
                      style={{
                        left: 0,
                        width: "100%",
                        height: 0,
                        position: "relative",
                        paddingBottom: "56.25%",
                      }}
                      className="bg-ink-green border-b border-line"
                    >
                      <iframe
                        src={iframeSrc}
                        title={news.title || `News Video ${idx + 1}`}
                        style={{
                          top: 0,
                          left: 0,
                          width: "100%",
                          height: "100%",
                          position: "absolute",
                          border: 0,
                        }}
                        allowFullScreen
                        scrolling="no"
                        allow="accelerometer *; clipboard-write *; encrypted-media *; gyroscope *; picture-in-picture *; web-share *;"
                        referrerPolicy="strict-origin"
                        loading="lazy"
                      />
                    </div>
                  ) : (
                    <a
                      href={rawUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="aspect-video bg-ink-green/5 border-b border-line flex items-center justify-center text-ink-green font-bold text-xs uppercase tracking-wider"
                    >
                      Watch on {platformLabel}
                    </a>
                  )}

                  <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      {news.category?.trim() && (
                        <span className="inline-block text-[10px] font-bold uppercase tracking-widest text-brass mb-1">
                          {news.category.trim()}
                        </span>
                      )}
                      <h3 className="font-serif text-sm font-bold text-ink-green line-clamp-2">
                        {news.title?.trim() || "Market Update"}
                      </h3>
                    </div>

                    <a
                      href={rawUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brass hover:text-ink-green pt-2 border-t border-line"
                    >
                      <span>Watch on {platformLabel}</span>
                      <ExternalLink className="size-3" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>

          {youtubeChannelUrl && (
            <div className="flex justify-end pt-5">
              <a
                href={youtubeChannelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-brass hover:bg-brass-hover text-paper text-xs font-bold transition-colors shadow-sm"
              >
                <span>Visit YouTube Channel</span>
                <ExternalLink className="size-3.5" />
              </a>
            </div>
          )}
        </section>
      )}
        </>
      )}

    </div>
  );
}
