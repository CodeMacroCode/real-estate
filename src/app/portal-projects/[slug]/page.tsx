import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import {
  getPublicProjectBySlug,
  resolveAdminByHostOrSlug,
  getTopLocationsForTenant,
} from "@/services/publicPortalService";
import { isPlatformHost, normalizeHostname } from "@/lib/domains/normalize";
import {
  buildPortalMetadata,
  buildRealEstateListingJsonLd,
  resolvePortalTenant,
  serializeJsonLd,
} from "@/lib/seo/portalMetadata";
import { ProjectDetailInquiryForm } from "@/components/project/ProjectDetailInquiryForm";
import { ProjectMasterPlanViewer } from "@/components/project/ProjectMasterPlanViewer";
import { SocialMediaShowcase } from "@/components/portal/SocialMediaShowcase";
import { normalizeSocialMediaUrls } from "@/lib/socialMediaUtils";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { formatPrice } from "@/lib/portalUtils";
import { getPropertyAreaMeta } from "@/lib/propertyFormHelpers";
import {
  MapPin,
  ShieldCheck,
  ArrowLeft,
  Building,
  Layers,
  Phone,
  Download,
  CalendarCheck,
  Sparkles,
  MessageCircle,
  Award,
  Car,
  Smile,
  Waves,
  Dumbbell,
  Trees,
  Zap,
  Droplets,
  Trophy,
  ArrowUpDown,
} from "lucide-react";

function getAmenityMeta(amenity: string) {
  const lower = amenity.toLowerCase();
  if (lower.includes("play") || lower.includes("child") || lower.includes("kid")) {
    return {
      Icon: Smile,
      subtitle: "Safe, dedicated recreational zone for kids",
    };
  }
  if (lower.includes("park") || lower.includes("car") || lower.includes("garage")) {
    return {
      Icon: Car,
      subtitle: "Dedicated covered & visitor parking bays",
    };
  }
  if (lower.includes("cctv") || lower.includes("security") || lower.includes("guard") || lower.includes("gate")) {
    return {
      Icon: ShieldCheck,
      subtitle: "24/7 gated surveillance & intercom access",
    };
  }
  if (lower.includes("pool") || lower.includes("swim") || lower.includes("aqua")) {
    return {
      Icon: Waves,
      subtitle: "Resort-style leisure pool & deck area",
    };
  }
  if (lower.includes("gym") || lower.includes("fitness") || lower.includes("yoga")) {
    return {
      Icon: Dumbbell,
      subtitle: "Modern fitness studio & wellness space",
    };
  }
  if (lower.includes("garden") || lower.includes("green") || lower.includes("landscape") || lower.includes("jog")) {
    return {
      Icon: Trees,
      subtitle: "Lush landscaped greens & walking trails",
    };
  }
  if (lower.includes("power") || lower.includes("backup") || lower.includes("solar")) {
    return {
      Icon: Zap,
      subtitle: "Uninterrupted power backup for common areas",
    };
  }
  if (lower.includes("water") || lower.includes("rain") || lower.includes("harvest")) {
    return {
      Icon: Droplets,
      subtitle: "24/7 water supply & rainwater harvesting",
    };
  }
  if (lower.includes("lift") || lower.includes("elevator")) {
    return {
      Icon: ArrowUpDown,
      subtitle: "High-speed passenger & service elevators",
    };
  }
  if (lower.includes("sport") || lower.includes("court") || lower.includes("tennis") || lower.includes("badminton")) {
    return {
      Icon: Trophy,
      subtitle: "Dedicated indoor & outdoor sports courts",
    };
  }
  return {
    Icon: Sparkles,
    subtitle: "Thoughtfully curated resident lifestyle facility",
  };
}

interface PublicProjectDetailPageProps {
  params: Promise<{
    slug: string;
  }>;
  searchParams?: Promise<{
    agency?: string;
    adminId?: string;
  }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: PublicProjectDetailPageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const tenant = await resolvePortalTenant(resolvedSearchParams);

  if (tenant.isCustomDomain && !tenant.agencyBranding) {
    return { title: "Project Not Found" };
  }

  const project = await getPublicProjectBySlug(
    resolvedParams.slug,
    tenant.isCustomDomain ? tenant.agencyBranding?.adminId : undefined,
  );
  if (!project) {
    return { title: "Project Not Found" };
  }

  let effectiveBranding = tenant.agencyBranding;
  if (!effectiveBranding) {
    const fallbackKey = project.agency?.agencySlug || project.agency?.adminId;
    if (fallbackKey) {
      effectiveBranding = await resolveAdminByHostOrSlug(fallbackKey);
    }
  }

  const projectImages = [
    ...(project.media?.coverImage ? [project.media.coverImage] : []),
    ...(Array.isArray(project.media?.images) ? project.media.images : []),
  ].filter(Boolean);

  return buildPortalMetadata({
    pageType: "project-detail",
    agencyBranding: effectiveBranding,
    origin: tenant.origin,
    pathname: `/portal-projects/${project.slug}`,
    isCustomDomain: tenant.isCustomDomain,
    overrides: {
      title: `${project.name} by ${project.developerName} | ${project.location.city}`,
      description:
        project.description?.trim() ||
        `Discover ${project.projectType} units at ${project.name} in ${project.location.city}. MahaRERA approved development.`,
      images: projectImages,
    },
  });
}

export default async function PublicProjectDetailPage({
  params,
  searchParams,
}: PublicProjectDetailPageProps) {
  const resolvedParams = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};

  const headerList = await headers();
  const rawHost = (
    headerList.get("x-forwarded-host") ||
    headerList.get("host") ||
    ""
  )
    .split(",")[0]
    .trim();
  const normalizedHost = normalizeHostname(rawHost);
  const isCustomDomain = Boolean(normalizedHost && !isPlatformHost(normalizedHost));

  let tenantFromHost: Awaited<ReturnType<typeof resolveAdminByHostOrSlug>> = null;
  if (isCustomDomain) {
    tenantFromHost = await resolveAdminByHostOrSlug(normalizedHost);
    if (!tenantFromHost) {
      notFound();
    }
  }

  const project = await getPublicProjectBySlug(
    resolvedParams.slug,
    tenantFromHost?.adminId,
  );

  if (!project) {
    notFound();
  }

  const agencySlug = isCustomDomain
    ? tenantFromHost?.agencySlug || ""
    : resolvedSearchParams.agency || project.agency?.agencySlug || "";
  const targetAdminId = isCustomDomain
    ? tenantFromHost?.adminId
    : resolvedSearchParams.adminId || project.agency?.adminId;

  const agencyBranding = isCustomDomain
    ? tenantFromHost
    : agencySlug
    ? await resolveAdminByHostOrSlug(agencySlug)
    : targetAdminId
      ? await resolveAdminByHostOrSlug(targetAdminId)
      : null;

  const topLocations = await getTopLocationsForTenant(
    agencyBranding?.adminId || targetAdminId,
  );

  const officePhone =
    agencyBranding?.settings?.contact?.phone ||
    project.agency?.phone ||
    agencyBranding?.settings?.contact?.alternatePhone ||
    null;

  const backToProjectsHref = isCustomDomain
    ? "/portal-projects"
    : agencySlug
      ? `/portal-projects?agency=${agencySlug}`
      : targetAdminId
        ? `/portal-projects?adminId=${targetAdminId}`
        : "/portal-projects";

  const priceDisplay =
    project.pricingMode === "per_sqft" && project.pricePerUnitArea
      ? `₹${project.pricePerUnitArea.toLocaleString("en-IN")} / sq.ft`
      : project.price
        ? formatPrice(project.price)
        : "Price on Request";
  const areaMeta = getPropertyAreaMeta(project.projectType, project.pricingMode);

  const mainCover = project.media?.coverImage || project.media?.images?.[0];

  const proto =
    (headerList.get("x-forwarded-proto") || "").split(",")[0].trim() ||
    (normalizedHost === "localhost" || normalizedHost === "127.0.0.1"
      ? "http"
      : "https");
  const pageUrl = rawHost
    ? `${proto}://${rawHost}/portal-projects/${project.slug}`
    : undefined;
  const jsonLd = buildRealEstateListingJsonLd({
    kind: "project",
    item: project,
    agencyBranding,
    url: pageUrl,
  });

  return (
    <div
      className="min-h-screen bg-paper text-ink flex flex-col justify-between"
      style={
        {
          ...(agencyBranding?.settings?.theme?.primaryColor
            ? { "--ink-green": agencyBranding.settings.theme.primaryColor }
            : {}),
          ...(agencyBranding?.settings?.theme?.deepColor
            ? { "--deep-green": agencyBranding.settings.theme.deepColor }
            : {}),
          ...(agencyBranding?.settings?.theme?.accentColor
            ? { "--brass": agencyBranding.settings.theme.accentColor }
            : {}),
          ...(agencyBranding?.settings?.theme?.paperColor
            ? { "--paper": agencyBranding.settings.theme.paperColor }
            : {}),
        } as React.CSSProperties
      }
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <PublicHeader
        agencyName={agencyBranding?.agencyName || project.agency?.agencyName}
        agencySlug={agencyBranding?.agencySlug || agencySlug || undefined}
        adminId={agencyBranding?.adminId || targetAdminId}
        settings={agencyBranding?.settings}
        isCustomDomain={isCustomDomain}
      />

      <main className="flex-1">
        {/* 1. Full-Bleed Luxury Hero Banner */}
        <section className="relative min-h-[76vh] flex items-center justify-center overflow-hidden bg-deep-green text-paper">
          {mainCover && (
            <img
              src={mainCover}
              alt={project.name}
              className="absolute inset-0 w-full h-full object-cover scale-105"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/55 to-deep-green/95" />

          {/* Top-left subtle back breadcrumb */}
          <div className="absolute top-5 left-4 sm:left-8 z-20 flex items-center gap-2">
            <Link
              href={backToProjectsHref}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-black/45 text-paper/90 hover:bg-black/70 border border-white/20 backdrop-blur-xs transition"
            >
              <ArrowLeft className="size-3.5" />
              <span>All Projects</span>
            </Link>
          </div>

          {/* Centered Hero Content */}
          <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-[11px] font-bold uppercase tracking-[0.16em] text-brass mb-5">
              <Sparkles className="size-3.5" />
              <span>
                {project.projectType} &bull; By {project.developerName}
              </span>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-7xl font-bold text-paper tracking-tight leading-[1.08]">
              {project.name}
            </h1>

            <p className="mt-4 inline-flex items-center justify-center gap-1.5 text-sm sm:text-base text-paper/85">
              <MapPin className="size-4 text-brass shrink-0" />
              <span>{project.location.city}</span>
            </p>

            {/* Glassmorphism Highlight Pills */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <div className="px-6 py-3.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 min-w-[170px]">
                <span className="text-[10px] uppercase tracking-widest text-paper/70 block font-semibold">
                  Starting Investment
                </span>
                <span className="font-serif text-2xl sm:text-3xl font-bold text-brass mt-0.5 block">
                  {priceDisplay}
                </span>
              </div>

              {project.carpetArea ? (
                <div className="px-6 py-3.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 min-w-[170px]">
                  <span className="text-[10px] uppercase tracking-widest text-paper/70 block font-semibold">
                    {areaMeta.shortLabel}
                  </span>
                  <span className="font-serif text-2xl sm:text-3xl font-bold text-paper mt-0.5 block">
                    {project.carpetArea.toLocaleString()} Sq.Ft
                  </span>
                  {project.areaDescription && (
                    <span className="text-xs text-paper/80 mt-1 block">
                      {project.areaDescription}
                    </span>
                  )}
                </div>
              ) : project.areaDescription ? (
                <div className="px-6 py-3.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 min-w-[170px]">
                  <span className="text-[10px] uppercase tracking-widest text-paper/70 block font-semibold">
                    Area Description
                  </span>
                  <span className="text-sm font-semibold text-paper mt-1 block">
                    {project.areaDescription}
                  </span>
                </div>
              ) : (
                <div className="px-6 py-3.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 min-w-[170px]">
                  <span className="text-[10px] uppercase tracking-widest text-paper/70 block font-semibold">
                    Development Type
                  </span>
                  <span className="font-serif text-2xl sm:text-3xl font-bold text-paper mt-0.5 block">
                    {project.projectType}
                  </span>
                </div>
              )}

              <div className="px-6 py-3.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 min-w-[170px]">
                <span className="text-[10px] uppercase tracking-widest text-paper/70 block font-semibold">
                  Inventory Scale
                </span>
                <span className="font-serif text-2xl sm:text-3xl font-bold text-paper mt-0.5 block">
                  {project.totalUnits ? `${project.totalUnits} Units` : "Curated"}
                </span>
              </div>
            </div>

            {/* Primary Hero CTAs */}
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <a
                href="#contact"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-brass hover:bg-brass/90 text-paper text-xs sm:text-sm font-bold uppercase tracking-wider shadow-lg transition"
              >
                <CalendarCheck className="size-4" />
                <span>Book a Free Site Visit</span>
              </a>
              {project.media?.brochureUrl && (
                <a
                  href={project.media.brochureUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-white/15 hover:bg-white/25 text-paper border border-white/30 backdrop-blur-sm text-xs sm:text-sm font-bold uppercase tracking-wider transition"
                >
                  <Download className="size-4" />
                  <span>Download Brochure</span>
                </a>
              )}
            </div>
          </div>
        </section>

        {/* Quick Section Anchor Bar */}
        <div className="bg-card-white border-b border-line sticky top-16 z-30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-center gap-2 sm:gap-6 overflow-x-auto py-3 text-xs font-bold uppercase tracking-wider text-muted-ink">
            <a href="#overview" className="hover:text-ink-green whitespace-nowrap transition">
              Overview
            </a>
            {project.amenities && project.amenities.length > 0 && (
              <a href="#amenities" className="hover:text-ink-green whitespace-nowrap transition">
                Amenities
              </a>
            )}
            <a href="#gallery" className="hover:text-ink-green whitespace-nowrap transition">
              Explore &amp; Plans
            </a>
            <a href="#contact" className="text-brass hover:text-ink-green whitespace-nowrap transition">
              Site Visit
            </a>
          </div>
        </div>

        {/* 2. About The Project & Key Highlights */}
        <section id="overview" className="py-14 sm:py-18 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto space-y-10">
            <div className="text-center max-w-3xl mx-auto">
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-brass block">
                About The Project
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-green mt-2">
                Crafted for Modern Living &amp; Lasting Value
              </h2>
              {project.description && (
                <p className="mt-4 text-sm sm:text-base text-body-muted leading-relaxed whitespace-pre-line">
                  {project.description}
                </p>
              )}
              {project.areaDescription && (
                <div className="mt-6 bg-card-white border border-line rounded-xl p-5 text-left shadow-xs">
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-brass block">
                    Area Description
                  </span>
                  <p className="mt-1.5 text-sm sm:text-base font-medium text-ink leading-relaxed whitespace-pre-wrap break-words">
                    {project.areaDescription}
                  </p>
                </div>
              )}
            </div>

            {/* 3 Key Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
              <div className="group bg-card-white border border-line rounded-2xl p-6 text-center shadow-xs hover:shadow-md hover:border-brass/70 transition-all">
                <div className="size-11 rounded-xl bg-ink-green text-brass flex items-center justify-center mx-auto mb-3 shadow-xs group-hover:bg-brass group-hover:text-paper transition-colors">
                  <Building className="size-5" strokeWidth={1.8} />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-muted-ink block">
                  Developer
                </span>
                <div className="font-serif text-lg sm:text-xl font-bold text-ink-green mt-1.5 truncate">
                  {project.developerName}
                </div>
              </div>
              <div className="group bg-card-white border border-line rounded-2xl p-6 text-center shadow-xs hover:shadow-md hover:border-brass/70 transition-all">
                <div className="size-11 rounded-xl bg-ink-green text-brass flex items-center justify-center mx-auto mb-3 shadow-xs group-hover:bg-brass group-hover:text-paper transition-colors">
                  <Layers className="size-5" strokeWidth={1.8} />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-muted-ink block">
                  Total Inventory
                </span>
                <div className="font-serif text-lg sm:text-xl font-bold text-ink-green mt-1.5">
                  {project.totalUnits
                    ? `${project.totalUnits} Units`
                    : "Master Layout"}
                </div>
              </div>
              <div className="group bg-card-white border border-line rounded-2xl p-6 text-center shadow-xs hover:shadow-md hover:border-brass/70 transition-all">
                <div className="size-11 rounded-xl bg-ink-green text-brass flex items-center justify-center mx-auto mb-3 shadow-xs group-hover:bg-brass group-hover:text-paper transition-colors">
                  <ShieldCheck className="size-5" strokeWidth={1.8} />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-muted-ink block">
                  RERA Compliance
                </span>
                <div className="font-serif text-lg sm:text-xl font-bold text-ink-green mt-1.5 truncate">
                  {project.reraNumber || "Verified Title"}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Lifestyle Amenities */}
        {project.amenities && project.amenities.length > 0 && (
          <section id="amenities" className="py-14 sm:py-16 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto space-y-8">
              <div className="text-center max-w-2xl mx-auto">
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-brass block">
                  Lifestyle Amenities
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-green mt-2">
                  Clubhouse, Sports &amp; Civic Amenities
                </h2>
              </div>

              <div
                className={`grid grid-cols-1 sm:grid-cols-2 gap-5 ${
                  project.amenities.length <= 3 ||
                  project.amenities.length === 5 ||
                  project.amenities.length === 6
                    ? "lg:grid-cols-3"
                    : "lg:grid-cols-4"
                }`}
              >
                {project.amenities.map((amenity, idx) => {
                  const { Icon, subtitle } = getAmenityMeta(amenity);
                  return (
                    <div
                      key={idx}
                      className="group bg-card-white border border-line rounded-2xl p-6 shadow-xs hover:shadow-md hover:border-brass/70 transition-all flex flex-col items-start gap-4"
                    >
                      <div className="size-12 rounded-xl bg-ink-green text-brass flex items-center justify-center shrink-0 shadow-xs group-hover:bg-brass group-hover:text-paper transition-colors">
                        <Icon className="size-5" strokeWidth={1.8} />
                      </div>
                      <div className="space-y-1">
                        <h3 className="font-serif text-lg font-bold text-ink-green leading-snug">
                          {amenity}
                        </h3>
                        <p className="text-xs text-muted-ink leading-relaxed">
                          {subtitle}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* 5. Visual Experience — Explore Project (2-Column Feature Cards) & Master Plan */}
        <section
          id="gallery"
          className="py-14 sm:py-16 px-4 sm:px-6 lg:px-8 bg-card-white border-y border-line"
        >
          <div className="max-w-7xl mx-auto space-y-12">
            {(() => {
              const featureList = (project.media?.featureImages || [])
                .filter((f) => f.imageUrl || f.title)
                .slice(0, 6);

              if (featureList.length > 0) {
                return (
                  <div className="space-y-8">
                    <div className="text-center max-w-2xl mx-auto">
                      <span className="text-xs font-bold uppercase tracking-[0.18em] text-brass block">
                        Visual Experience
                      </span>
                      <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-green mt-2">
                        Explore {project.name}
                      </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
                      {featureList.map((feat, idx) => (
                        <div
                          key={idx}
                          className="group bg-paper border border-line rounded-2xl overflow-hidden shadow-xs hover:shadow-lg hover:border-brass/70 transition-all"
                        >
                          <div className="relative h-64 sm:h-72 bg-ink-green/5 overflow-hidden">
                            {feat.imageUrl ? (
                              <img
                                src={feat.imageUrl}
                                alt={feat.title || `Feature ${idx + 1}`}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-ink-green/10 text-ink-green">
                                <Sparkles className="size-10 text-brass" />
                              </div>
                            )}
                          </div>
                          <div className="px-6 py-4 border-t border-line bg-card-white flex items-center justify-between gap-3">
                            <h3 className="font-serif text-lg sm:text-xl font-bold text-ink-green truncate">
                              {feat.title || `Project Feature ${idx + 1}`}
                            </h3>
                            <span className="text-[11px] font-mono font-bold text-brass shrink-0">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }

              return null;
            })()}

            <div className="space-y-6">
              <div className="text-center max-w-2xl mx-auto">
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-brass block">
                  Master Plan &amp; Blueprints
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink-green mt-2">
                  Sanctioned Site Layout &amp; Phasing Plans
                </h2>
              </div>
              <ProjectMasterPlanViewer
                projectName={project.name}
                masterPlanUrl={project.media?.masterPlanUrl || mainCover}
                reraNumber={project.reraNumber}
              />
            </div>
          </div>
        </section>

        {/* 6. Audio Visuals / Walkthroughs */}
        {(() => {
          const socialUrls = normalizeSocialMediaUrls(
            project.media?.socialMediaUrls,
            project.media?.socialMediaUrl,
          );
          if (socialUrls.length === 0) return null;
          return (
            <section id="walkthrough" className="py-14 sm:py-16 px-4 sm:px-6 lg:px-8">
              <div className="max-w-7xl mx-auto">
                <SocialMediaShowcase
                  compactSingle={socialUrls.length === 1}
                  heading="Audio Visuals &amp; Project Walkthroughs"
                  items={socialUrls.map((url, idx) => ({
                    id: `${project.id}-social-${idx}`,
                    title: project.name,
                    subtitle: `${project.location?.city || ""} • ${project.developerName}`,
                    socialMediaUrl: url,
                    fallbackImageUrl:
                      project.media.coverImage || project.media.images?.[0],
                  }))}
                  channelUrl={agencyBranding?.settings?.socialLinks?.youtube}
                />
              </div>
            </section>
          );
        })()}

        {/* 7. Trust & Authority Band */}
        <section className="py-12 sm:py-14 px-4 sm:px-6 lg:px-8 bg-ink-green text-paper border-y-2 border-brass">
          <div className="max-w-5xl mx-auto text-center space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold uppercase tracking-widest text-brass">
              <Award className="size-3.5" />
              Trust &amp; Authority
            </div>
            <h2 className="font-serif text-2xl sm:text-4xl font-bold">
              The {project.developerName} Advantage
            </h2>
            <p className="text-sm text-paper/80 max-w-2xl mx-auto">
              Verified documentation, transparent milestone billing, and dedicated site-visit assistance by{" "}
              {agencyBranding?.agencyName || project.agency?.agencyName || "our advisory team"}.
            </p>
            {project.reraNumber && (
              <div className="pt-2">
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-black/25 border border-brass/50 text-xs font-mono text-brass">
                  <ShieldCheck className="size-4" />
                  RERA Registration No: {project.reraNumber}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* 8. Get In Touch / Book a Free Site Visit */}
        <section id="contact" className="py-14 sm:py-18 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-brass block">
                  Get In Touch
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-green mt-2">
                  Schedule Your Site Visit Today
                </h2>
                <p className="mt-3 text-sm text-muted-ink leading-relaxed">
                  Connect directly with our project specialists for floor plans, unit availability, pricing sheets, and guided site tours.
                </p>
              </div>

              <div className="space-y-3">
                {officePhone && (
                  <a
                    href={`tel:${officePhone}`}
                    className="flex items-center gap-4 p-4 rounded-2xl bg-card-white border border-line hover:border-brass transition"
                  >
                    <div className="size-11 rounded-xl bg-ink-green text-paper flex items-center justify-center shrink-0">
                      <Phone className="size-5 text-brass" />
                    </div>
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-muted-ink">
                        Call Us Directly
                      </div>
                      <div className="text-base font-bold text-ink-green">
                        {officePhone}
                      </div>
                    </div>
                  </a>
                )}

                {agencyBranding?.settings?.contact?.whatsappNumber && (
                  <a
                    href={`https://wa.me/${String(agencyBranding.settings.contact.whatsappNumber).replace(/[^0-9]/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-4 p-4 rounded-2xl bg-card-white border border-line hover:border-brass transition"
                  >
                    <div className="size-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <MessageCircle className="size-5" />
                    </div>
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-muted-ink">
                        WhatsApp Us
                      </div>
                      <div className="text-base font-bold text-ink-green">
                        Quick response guaranteed
                      </div>
                    </div>
                  </a>
                )}

                <div className="flex items-center gap-4 p-4 rounded-2xl bg-card-white border border-line">
                  <div className="size-11 rounded-xl bg-paper border border-line text-ink-green flex items-center justify-center shrink-0">
                    <Building className="size-5 text-brass" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-muted-ink">
                      Project Reference
                    </div>
                    <div className="text-sm font-bold text-ink">
                      {project.name} ({project.projectId || "PRJ"})
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <ProjectDetailInquiryForm
                projectId={project.id}
                projectName={project.name}
                projectCode={project.projectId}
                adminId={
                  resolvedSearchParams.adminId || project.agency?.adminId
                }
                brochureUrl={project.media?.brochureUrl}
              />
            </div>
          </div>
        </section>
      </main>

      <PublicFooter
        agencyName={agencyBranding?.agencyName || project.agency?.agencyName}
        agencySlug={agencyBranding?.agencySlug || agencySlug || undefined}
        adminId={agencyBranding?.adminId || targetAdminId}
        topLocations={topLocations}
        settings={agencyBranding?.settings}
        isCustomDomain={isCustomDomain}
      />
    </div>
  );
}
