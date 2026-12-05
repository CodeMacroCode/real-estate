import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import {
  getPublicProperties,
  resolveAdminByHostOrSlug,
  getTopLocationsForTenant,
} from "@/services/publicPortalService";
import { isPlatformHost, normalizeHostname } from "@/lib/domains/normalize";
import {
  buildRealEstateAgentJsonLd,
  getPortalPageMetadata,
  serializeJsonLd,
} from "@/lib/seo/portalMetadata";
import { PublicListingsClient } from "./PublicListingsClient";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";

export const dynamic = "force-dynamic";

interface PublicListingsPageProps {
  searchParams: Promise<{
    adminId?: string;
    agency?: string;
    category?: string;
    propertyType?: string;
    transactionType?: string;
    city?: string;
    locality?: string;
    bedrooms?: string;
    minPrice?: string;
    maxPrice?: string;
    search?: string;
    page?: string;
    limit?: string;
    sort?: string;
  }>;
}

export async function generateMetadata({
  searchParams,
}: PublicListingsPageProps): Promise<Metadata> {
  const resolvedSearchParams = await searchParams;
  return getPortalPageMetadata({
    pageType: "properties",
    pathname: "/portal-listings",
    searchParams: resolvedSearchParams,
  });
}

export default async function PublicListingsPage({
  searchParams,
}: PublicListingsPageProps) {
  const resolvedSearchParams = await searchParams;
  const headerList = await headers();
  const host = headerList.get("host") || "";
  const normalizedHost = normalizeHostname(host);
  const isCustomDomain =
    Boolean(normalizedHost) && !isPlatformHost(normalizedHost);

  const tenantFromQuery = resolvedSearchParams.agency
    ? await resolveAdminByHostOrSlug(resolvedSearchParams.agency)
    : resolvedSearchParams.adminId
      ? await resolveAdminByHostOrSlug(resolvedSearchParams.adminId)
      : null;

  const tenantFromHost =
    !tenantFromQuery && host ? await resolveAdminByHostOrSlug(host) : null;

  const agencyBranding = tenantFromQuery || tenantFromHost || null;

  if (
    !resolvedSearchParams.agency &&
    resolvedSearchParams.adminId &&
    agencyBranding?.agencySlug
  ) {
    const nextParams = new URLSearchParams();
    for (const [k, v] of Object.entries(resolvedSearchParams)) {
      if (v !== undefined && k !== "adminId" && k !== "agency") {
        nextParams.set(k, v);
      }
    }
    nextParams.set("agency", agencyBranding.agencySlug);
    redirect(`/portal-listings?${nextParams.toString()}`);
  }

  const targetAdminId =
    agencyBranding?.adminId || resolvedSearchParams.adminId || undefined;

  const activeCity =
    resolvedSearchParams.city || resolvedSearchParams.locality;

  const [data, topLocations] = await Promise.all([
    getPublicProperties({
      adminId: targetAdminId,
      category: resolvedSearchParams.category,
      propertyType: resolvedSearchParams.propertyType,
      transactionType: resolvedSearchParams.transactionType,
      city: activeCity,
      bedrooms: resolvedSearchParams.bedrooms,
      minPrice: resolvedSearchParams.minPrice,
      maxPrice: resolvedSearchParams.maxPrice,
      search: resolvedSearchParams.search,
      page: resolvedSearchParams.page || 1,
      limit: resolvedSearchParams.limit || 12,
      sort: resolvedSearchParams.sort,
    }),
    getTopLocationsForTenant(targetAdminId),
  ]);

  const rawHost = (
    headerList.get("x-forwarded-host") ||
    headerList.get("host") ||
    ""
  )
    .split(",")[0]
    .trim();
  const proto =
    (headerList.get("x-forwarded-proto") || "").split(",")[0].trim() ||
    (rawHost.includes("localhost") || rawHost.startsWith("127.0.0.1")
      ? "http"
      : "https");
  const pageUrl = rawHost ? `${proto}://${rawHost}/portal-listings` : undefined;
  const jsonLd = buildRealEstateAgentJsonLd({
    agencyBranding,
    url: pageUrl,
  });

  const clientSearchParams = {
    ...resolvedSearchParams,
    agency: agencyBranding?.agencySlug || resolvedSearchParams.agency,
  };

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
        agencyName={agencyBranding?.agencyName}
        agencySlug={agencyBranding?.agencySlug || resolvedSearchParams.agency}
        adminId={targetAdminId}
        settings={agencyBranding?.settings}
        isCustomDomain={isCustomDomain}
      />
      <main className="flex-1">
        <PublicListingsClient
          initialProperties={data.properties}
          initialPagination={data.pagination}
          topLocations={topLocations}
          searchParams={clientSearchParams}
          agencyBranding={agencyBranding}
        />
      </main>
      <PublicFooter
        agencyName={agencyBranding?.agencyName}
        agencySlug={agencyBranding?.agencySlug || resolvedSearchParams.agency}
        adminId={targetAdminId}
        topLocations={topLocations}
        settings={agencyBranding?.settings}
        isCustomDomain={isCustomDomain}
      />
    </div>
  );
}
