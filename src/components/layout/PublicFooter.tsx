"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building,
  ShieldCheck,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";
import {
  FaFacebookF,
  FaInstagram,
  FaLinkedinIn,
  FaYoutube,
  FaXTwitter,
} from "react-icons/fa6";
import { appendTenantQuery, resolvePortalTenant } from "@/lib/portalUtils";
import { isPlatformHost } from "@/lib/domains/normalize";

interface PublicFooterProps {
  agencyName?: string;
  agencySlug?: string;
  adminId?: string;
  topLocations?: string[];
  settings?: any;
  isCustomDomain?: boolean;
}

function parseHexRgb(hex?: string | null): [number, number, number] | null {
  if (!hex || typeof hex !== "string") return null;
  const cleaned = hex.trim().replace(/^#/, "");
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    return [r, g, b].some(Number.isNaN) ? null : [r, g, b];
  }
  if (cleaned.length === 6) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    return [r, g, b].some(Number.isNaN) ? null : [r, g, b];
  }
  return null;
}

function getRelativeLuminance([r, g, b]: [number, number, number]): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function getContrastRatio(hexA: string, hexB: string): number {
  const rgbA = parseHexRgb(hexA);
  const rgbB = parseHexRgb(hexB);
  if (!rgbA || !rgbB) return 1;
  const lumA = getRelativeLuminance(rgbA);
  const lumB = getRelativeLuminance(rgbB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export function PublicFooter({
  agencyName,
  agencySlug,
  adminId: adminIdProp,
  topLocations = [],
  settings,
  isCustomDomain,
}: PublicFooterProps) {
  const [onCustomDomain, setOnCustomDomain] = useState(Boolean(isCustomDomain));
  const [clientQuery, setClientQuery] = useState<{
    agency?: string;
    adminId?: string;
  }>({});

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (isCustomDomain === undefined) {
        setOnCustomDomain(!isPlatformHost(window.location.hostname));
      } else {
        setOnCustomDomain(isCustomDomain);
      }
      const params = new URLSearchParams(window.location.search);
      const qAgency = params.get("agency") || undefined;
      const qAdminId = params.get("adminId") || undefined;
      if (qAgency || qAdminId) {
        setClientQuery({ agency: qAgency, adminId: qAdminId });
      }
    }
  }, [isCustomDomain]);

  const tenant = resolvePortalTenant({
    isCustomDomain: onCustomDomain,
    agencySlug,
    adminId: adminIdProp,
    searchAgency: clientQuery.agency,
    searchAdminId: clientQuery.adminId,
    settingsAdminId: settings?.adminId,
  });

  // Fallback locations only if tenant has no active listings
  const locationsToDisplay =
    topLocations.length > 0
      ? topLocations
      : ["Wardha Road", "Dharampeth", "Besa", "Hingna Road", "Amravati Road"];

  const displayName = settings?.branding?.companyName || agencyName || "Real Estate Agency";
  const aboutText = settings?.footer?.aboutText?.trim() || "";
  const badgeText = settings?.regulatory?.badgeText?.trim() || "";
  const copyrightText = settings?.footer?.copyrightText?.trim() || "";

  const contactAddress = settings?.contact?.address?.trim() || "";
  const contactPhone = settings?.contact?.phone?.trim() || "";
  const contactAlternatePhone = settings?.contact?.alternatePhone?.trim() || "";
  const contactEmail = settings?.contact?.email?.trim() || "";
  const socialLinks = settings?.socialLinks || {};
  const footerLogo = settings?.footer?.logoUrl || settings?.branding?.logoUrl;

  const footerBgColor = settings?.theme?.deepColor?.trim() || "#0b2d22";
  const rawPaperColor = settings?.theme?.paperColor?.trim() || "#f6f2ea";
  const rawAccentColor = settings?.theme?.accentColor?.trim() || "#b5822c";
  const bgRgb = parseHexRgb(footerBgColor);
  const isDarkFooter = bgRgb ? getRelativeLuminance(bgRgb) < 0.45 : true;

  const footerTextColor =
    getContrastRatio(footerBgColor, rawPaperColor) >= 4.5
      ? rawPaperColor
      : isDarkFooter
        ? "#f8fafc"
        : "#0f172a";

  const footerHeadingColor =
    getContrastRatio(footerBgColor, rawAccentColor) >= 3.2
      ? rawAccentColor
      : isDarkFooter
        ? "#e2e8f0"
        : "#1e293b";

  return (
    <footer
      id="contact"
      className="text-paper text-xs border-t-2"
      style={
        {
          backgroundColor: footerBgColor,
          borderColor: "var(--ink-green, #0e3b2e)",
          color: footerTextColor,
          "--paper": footerTextColor,
          "--brass": footerHeadingColor,
        } as React.CSSProperties
      }
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-8">
        {/* 4 Columns (brand blurb, Explore, Localities, Contact) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          {/* Col 1: Brand blurb */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              {footerLogo ? (
                <div className="h-9 max-w-[150px] flex items-center">
                  <img
                    src={footerLogo}
                    alt={displayName}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              ) : (
                <div className="size-7 bg-ink-green text-brass border border-brass flex items-center justify-center font-bold">
                  <Building className="size-4" strokeWidth={1.5} />
                </div>
              )}
              <div className="font-serif text-lg font-bold tracking-tight text-paper">
                {displayName}
              </div>
            </div>
            {aboutText && (
              <p className="text-paper/90 text-[11px] leading-relaxed">
                {aboutText}
              </p>
            )}
            {badgeText && (
              <div className="pt-1 flex items-center gap-1.5 text-brass text-[10px] font-semibold tracking-wider uppercase">
                <ShieldCheck className="size-3.5" strokeWidth={1.5} />
                <span>{badgeText}</span>
              </div>
            )}

            {/* Social Media Links with Real Icons */}
            {(socialLinks.facebook ||
              socialLinks.instagram ||
              socialLinks.linkedin ||
              socialLinks.youtube ||
              socialLinks.twitter) && (
              <div className="pt-2 flex items-center gap-2 text-paper/80">
                {socialLinks.facebook && (
                  <a
                    href={socialLinks.facebook}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Facebook"
                    className="size-7 flex items-center justify-center border border-paper/30 hover:border-brass hover:text-brass transition-all bg-ink-green/50"
                  >
                    <FaFacebookF className="size-3.5" />
                  </a>
                )}
                {socialLinks.instagram && (
                  <a
                    href={socialLinks.instagram}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Instagram"
                    className="size-7 flex items-center justify-center border border-paper/30 hover:border-brass hover:text-brass transition-all bg-ink-green/50"
                  >
                    <FaInstagram className="size-3.5" />
                  </a>
                )}
                {socialLinks.linkedin && (
                  <a
                    href={socialLinks.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="LinkedIn"
                    className="size-7 flex items-center justify-center border border-paper/30 hover:border-brass hover:text-brass transition-all bg-ink-green/50"
                  >
                    <FaLinkedinIn className="size-3.5" />
                  </a>
                )}
                {socialLinks.youtube && (
                  <a
                    href={socialLinks.youtube}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="YouTube"
                    className="size-7 flex items-center justify-center border border-paper/30 hover:border-brass hover:text-brass transition-all bg-ink-green/50"
                  >
                    <FaYoutube className="size-3.5" />
                  </a>
                )}
                {socialLinks.twitter && (
                  <a
                    href={socialLinks.twitter}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="X / Twitter"
                    className="size-7 flex items-center justify-center border border-paper/30 hover:border-brass hover:text-brass transition-all bg-ink-green/50"
                  >
                    <FaXTwitter className="size-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Col 2: Explore */}
          <div>
            <div className="text-brass font-bold text-[11px] uppercase tracking-widest mb-2.5">
              Explore Catalog
            </div>
            <ul className="space-y-1.5 text-[11px] text-paper/90 font-medium">
              <li>
                <Link
                  href={appendTenantQuery("/portal-properties", tenant)}
                  className="hover:text-brass transition-colors"
                >
                  Home &amp; All Listings
                </Link>
              </li>
              <li>
                <Link
                  href={appendTenantQuery(
                    "/portal-properties?transactionType=Sale",
                    tenant,
                  )}
                  className="hover:text-brass transition-colors"
                >
                  Properties for Sale
                </Link>
              </li>
              <li>
                <Link
                  href={appendTenantQuery(
                    "/portal-properties?transactionType=Rent",
                    tenant,
                  )}
                  className="hover:text-brass transition-colors"
                >
                  Rental Apartments &amp; Homes
                </Link>
              </li>
              <li>
                <Link
                  href={appendTenantQuery("/portal-projects", tenant)}
                  className="hover:text-brass transition-colors"
                >
                  Townships &amp; New Launches
                </Link>
              </li>
              <li>
                <Link
                  href={appendTenantQuery(
                    "/portal-properties?category=Commercial",
                    tenant,
                  )}
                  className="hover:text-brass transition-colors"
                >
                  Commercial Offices &amp; Retail
                </Link>
              </li>
              <li>
                <Link
                  href={appendTenantQuery(
                    "/portal-about",
                    tenant,
                  )}
                  className="hover:text-brass transition-colors"
                >
                  About Us &amp; Credentials
                </Link>
              </li>
              <li>
                <Link
                  href={appendTenantQuery(
                    "/portal-testimonials",
                    tenant,
                  )}
                  className="hover:text-brass transition-colors"
                >
                  Client Testimonials
                </Link>
              </li>
              <li>
                <Link
                  href={appendTenantQuery(
                    "/portal-contact",
                    tenant,
                  )}
                  className="hover:text-brass transition-colors"
                >
                  Contact &amp; Office Visit
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Key Localities */}
          <div>
            <div className="text-brass font-bold text-[11px] uppercase tracking-widest mb-2.5">
              Prime Localities
            </div>
            <ul className="space-y-1.5 text-[11px] text-paper/90 font-medium">
              {locationsToDisplay.map((loc) => (
                <li key={loc}>
                  <Link
                    href={appendTenantQuery(
                      `/portal-properties?city=${encodeURIComponent(loc)}`,
                      tenant,
                    )}
                    className="hover:text-brass transition-colors"
                  >
                    {loc}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Contact & Office */}
          <div>
            <div className="text-brass font-bold text-[11px] uppercase tracking-widest mb-2.5">
              Registry &amp; Office
            </div>
            <div className="space-y-2 text-[11px] text-paper/90">
              {contactAddress && (
                <div className="flex items-start gap-2">
                  <MapPin
                    className="size-3.5 text-brass shrink-0 mt-0.5"
                    strokeWidth={1.5}
                  />
                  <span>{contactAddress}</span>
                </div>
              )}
              {(contactPhone || contactAlternatePhone) && (
                <div className="flex items-start gap-2">
                  <Phone
                    className="size-3.5 text-brass shrink-0 mt-0.5"
                    strokeWidth={1.5}
                  />
                  <div className="flex flex-col gap-0.5">
                    {contactPhone && <span>{contactPhone}</span>}
                    {contactAlternatePhone && (
                      <span className="text-paper/80">{contactAlternatePhone}</span>
                    )}
                  </div>
                </div>
              )}
              {contactEmail && (
                <div className="flex items-center gap-2">
                  <Mail
                    className="size-3.5 text-brass shrink-0"
                    strokeWidth={1.5}
                  />
                  <span>{contactEmail}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Legal, Copyright */}
        {(copyrightText || badgeText) && (
          <div className="pt-3 border-t border-ink-green/40 text-[10px] text-paper/70 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>{copyrightText}</span>
            {badgeText && (
              <span className="inline-flex items-center gap-1.5 text-brass font-medium">
                <ShieldCheck className="size-3.5 shrink-0 text-brass" strokeWidth={1.5} />
                <span>{badgeText}</span>
              </span>
            )}
          </div>
        )}
      </div>
    </footer>
  );
}
