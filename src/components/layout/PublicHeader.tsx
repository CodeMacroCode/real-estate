"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Menu,
  X,
  ChevronDown,
  Building,
  CheckCircle2,
  Phone,
} from "lucide-react";
import { appendTenantQuery, resolvePortalTenant } from "@/lib/portalUtils";
import { isPlatformHost } from "@/lib/domains/normalize";

interface PublicHeaderProps {
  agencyName?: string;
  agencySlug?: string;
  adminId?: string;
  settings?: any;
  isCustomDomain?: boolean;
}

export function PublicHeader({
  agencyName,
  agencySlug,
  adminId: adminIdProp,
  settings,
  isCustomDomain,
}: PublicHeaderProps) {
  const pathname = usePathname() || "";
  const [onCustomDomain, setOnCustomDomain] = useState(Boolean(isCustomDomain));
  const [clientQuery, setClientQuery] = useState<{
    agency?: string;
    adminId?: string;
  }>({});
  const [txType, setTxType] = useState("");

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
      setTxType(params.get("transactionType") || "");
    }
  }, [isCustomDomain, pathname]);

  const tenant = resolvePortalTenant({
    isCustomDomain: onCustomDomain,
    agencySlug,
    adminId: adminIdProp,
    searchAgency: clientQuery.agency,
    searchAdminId: clientQuery.adminId,
    settingsAdminId: settings?.adminId,
  });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [buyDropdownOpen, setBuyDropdownOpen] = useState(false);
  const [rentDropdownOpen, setRentDropdownOpen] = useState(false);

  const displayName = settings?.branding?.companyName || agencyName || "Real Estate Agency";
  const displayTagline = settings?.branding?.tagline?.trim() || "";
  const logoUrl = settings?.branding?.logoUrl;
  const officePhone =
    settings?.contact?.phone?.trim() ||
    settings?.contact?.alternatePhone?.trim() ||
    settings?.contact?.whatsappNumber?.trim() ||
    "";
  const homeHref = onCustomDomain
    ? "/"
    : appendTenantQuery("/portal-properties", tenant);

  const isHomeActive = pathname === "/" || pathname === "/portal-properties";
  const isBuyActive =
    pathname.startsWith("/portal-listings") && txType.toLowerCase() === "sale";
  const isRentActive =
    pathname.startsWith("/portal-listings") &&
    (txType.toLowerCase() === "rent" || txType.toLowerCase() === "lease");
  const isPropertiesActive =
    (pathname.startsWith("/portal-listings") &&
      !isBuyActive &&
      !isRentActive) ||
    pathname.startsWith("/portal-properties/");
  const isProjectsActive = pathname.startsWith("/portal-projects");
  const isAboutActive = pathname.startsWith("/portal-about");
  const isTestimonialsActive = pathname.startsWith("/portal-testimonials");
  const isContactActive = pathname.startsWith("/portal-contact");

  const navVis = settings?.navbarVisibility || {};
  const showHome = navVis.home !== false;
  const showBuy = navVis.buy !== false;
  const showRent = navVis.rent !== false;
  const showProperties = navVis.properties !== false;
  const showProjects = navVis.projects !== false;
  const showAbout = navVis.about !== false;
  const showTestimonials = navVis.testimonials !== false;
  const showContact = navVis.contact !== false;

  const navLinkClass = (active: boolean) =>
    `px-3.5 h-full flex items-center border-b-2 transition-colors ${
      active
        ? "border-brass text-brass font-bold"
        : "border-transparent text-ink hover:border-brass hover:text-ink-green"
    }`;

  return (
    <>
      {/* PublicHeader (white, bottom border, sticky) */}
      <header className="sticky top-0 z-40 bg-card-white border-b border-line shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 md:grid md:grid-cols-[1fr_auto_1fr]">
          {/* Logo or Brand */}
          <Link
            href={homeHref}
            className="flex items-center gap-2.5 min-w-0 md:justify-self-start group focus-visible:outline-2"
          >
            {logoUrl ? (
              <div className="h-10 max-w-[140px] flex items-center">
                <img
                  src={logoUrl}
                  alt={displayName}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            ) : (
              <div className="size-9 bg-ink-green text-paper flex items-center justify-center border border-brass">
                <Building className="size-5 text-brass" strokeWidth={1.5} />
              </div>
            )}
            <div>
              <span className="font-serif text-xl font-bold tracking-tight text-ink-green block leading-tight">
                {displayName}
              </span>
              {displayTagline && (
                <div className="text-[9px] uppercase tracking-widest text-muted-ink font-semibold mt-0.5">
                  {displayTagline}
                </div>
              )}
            </div>
          </Link>

          {/* Desktop Navigation (centered) */}
          <nav className="hidden md:flex md:justify-self-center items-center justify-center gap-1 text-sm font-semibold text-ink h-16">
            {/* Home Link */}
            {showHome && (
              <Link
                href={homeHref}
                className={navLinkClass(isHomeActive)}
              >
                Home
              </Link>
            )}

            {/* Buy Dropdown */}
            {showBuy && (
              <div
                className="relative h-full flex items-center"
                onMouseEnter={() => setBuyDropdownOpen(true)}
                onMouseLeave={() => setBuyDropdownOpen(false)}
              >
              <button
                type="button"
                className={`flex items-center gap-1 px-3.5 h-full transition-colors border-b-2 ${
                  isBuyActive || buyDropdownOpen
                    ? "border-brass text-brass font-bold"
                    : "border-transparent text-ink hover:text-ink-green hover:border-brass"
                }`}
                aria-expanded={buyDropdownOpen}
              >
                <span>Buy</span>
                <ChevronDown className="w-4 h-4 text-muted-ink" strokeWidth={1.5} />
              </button>

              <AnimatePresence>
                {buyDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className="absolute top-full left-0 w-48 bg-card-white border border-line shadow-hard-green py-2 z-50"
                  >
                    <Link
                      href={appendTenantQuery("/portal-listings?transactionType=Sale", tenant)}
                      className="block px-4 py-2 text-xs font-medium text-ink hover:bg-paper hover:text-ink-green"
                    >
                      For Sale
                    </Link>
                    <Link
                      href={appendTenantQuery("/portal-projects", tenant)}
                      className="block px-4 py-2 text-xs font-medium text-ink hover:bg-paper hover:text-ink-green"
                    >
                      New Projects
                    </Link>
                    <Link
                      href={appendTenantQuery("/portal-listings?category=Commercial&transactionType=Sale", tenant)}
                      className="block px-4 py-2 text-xs font-medium text-ink hover:bg-paper hover:text-ink-green"
                    >
                      Commercial Buy
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
              </div>
            )}

            {/* Rent Dropdown */}
            {showRent && (
              <div
                className="relative h-full flex items-center"
                onMouseEnter={() => setRentDropdownOpen(true)}
                onMouseLeave={() => setRentDropdownOpen(false)}
              >
              <button
                type="button"
                className={`flex items-center gap-1 px-3.5 h-full transition-colors border-b-2 ${
                  isRentActive || rentDropdownOpen
                    ? "border-brass text-brass font-bold"
                    : "border-transparent text-ink hover:text-ink-green hover:border-brass"
                }`}
                aria-expanded={rentDropdownOpen}
              >
                <span>Rent</span>
                <ChevronDown className="w-4 h-4 text-muted-ink" strokeWidth={1.5} />
              </button>

              <AnimatePresence>
                {rentDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className="absolute top-full left-0 w-48 bg-card-white border border-line shadow-hard-green py-2 z-50"
                  >
                    <Link
                      href={appendTenantQuery("/portal-listings?transactionType=Rent", tenant)}
                      className="block px-4 py-2 text-xs font-medium text-ink hover:bg-paper hover:text-ink-green"
                    >
                      Rental Homes &amp; Villas
                    </Link>
                    <Link
                      href={appendTenantQuery("/portal-listings?category=Commercial&transactionType=Lease", tenant)}
                      className="block px-4 py-2 text-xs font-medium text-ink hover:bg-paper hover:text-ink-green"
                    >
                      Commercial Lease
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
              </div>
            )}

            {/* Properties Link */}
            {showProperties && (
              <Link
                href={appendTenantQuery("/portal-listings", tenant)}
                className={navLinkClass(isPropertiesActive)}
              >
                Properties
              </Link>
            )}

            {/* Projects Link */}
            {showProjects && (
              <Link
                href={appendTenantQuery("/portal-projects", tenant)}
                className={navLinkClass(isProjectsActive)}
              >
                Projects
              </Link>
            )}

            {/* About Us Link */}
            {showAbout && (
              <Link
                href={appendTenantQuery("/portal-about", tenant)}
                className={navLinkClass(isAboutActive)}
              >
                About Us
              </Link>
            )}

            {/* Testimonials Link */}
            {showTestimonials && (
              <Link
                href={appendTenantQuery("/portal-testimonials", tenant)}
                className={navLinkClass(isTestimonialsActive)}
              >
                Testimonials
              </Link>
            )}

            {/* Contact - Points to dedicated page */}
            {showContact && (
              <Link
                href={appendTenantQuery("/portal-contact", tenant)}
                className={navLinkClass(isContactActive)}
              >
                Contact
              </Link>
            )}
          </nav>

          {/* Right Column: Office Contact Number & Mobile Hamburger */}
          <div className="flex items-center justify-end gap-2.5 md:justify-self-end">
            {officePhone && (
              <a
                href={`tel:${officePhone}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[5px] bg-ink-green text-paper hover:bg-deep-green border border-brass/60 text-xs font-bold whitespace-nowrap transition shadow-2xs"
                title={`Call ${displayName}: ${officePhone}`}
              >
                <Phone className="size-3.5 text-brass shrink-0" strokeWidth={2} />
                <span className="hidden sm:inline">{officePhone}</span>
                <span className="sm:hidden">Call</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden p-2 text-ink hover:bg-paper border border-line"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-down Panel */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden border-t border-line bg-card-white overflow-hidden"
            >
              <div className="p-4 space-y-3">
                {showHome && (
                  <Link
                    href={homeHref}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block py-2 text-sm border-b border-soft-line ${
                      isHomeActive ? "text-brass font-bold" : "font-semibold text-ink"
                    }`}
                  >
                    Home
                  </Link>
                )}
                {showProperties && (
                  <Link
                    href={appendTenantQuery("/portal-listings", tenant)}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block py-2 text-sm border-b border-soft-line ${
                      isPropertiesActive ? "text-brass font-bold" : "font-semibold text-ink"
                    }`}
                  >
                    All Properties
                  </Link>
                )}
                {showBuy && (
                  <Link
                    href={appendTenantQuery("/portal-listings?transactionType=Sale", tenant)}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block py-2 text-sm border-b border-soft-line ${
                      isBuyActive ? "text-brass font-bold" : "font-semibold text-ink"
                    }`}
                  >
                    Buy Properties
                  </Link>
                )}
                {showRent && (
                  <Link
                    href={appendTenantQuery("/portal-listings?transactionType=Rent", tenant)}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block py-2 text-sm border-b border-soft-line ${
                      isRentActive ? "text-brass font-bold" : "font-semibold text-ink"
                    }`}
                  >
                    Rent Properties
                  </Link>
                )}
                {showProjects && (
                  <Link
                    href={appendTenantQuery("/portal-projects", tenant)}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block py-2 text-sm border-b border-soft-line ${
                      isProjectsActive ? "text-brass font-bold" : "font-semibold text-ink"
                    }`}
                  >
                    New Projects
                  </Link>
                )}
                {(showBuy || showRent || showProperties) && (
                  <Link
                    href={appendTenantQuery("/portal-listings?category=Commercial", tenant)}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2 text-sm font-semibold text-ink border-b border-soft-line"
                  >
                    Commercial Spaces
                  </Link>
                )}
                {showAbout && (
                  <Link
                    href={appendTenantQuery("/portal-about", tenant)}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block py-2 text-sm border-b border-soft-line ${
                      isAboutActive ? "text-brass font-bold" : "font-semibold text-ink"
                    }`}
                  >
                    About Us
                  </Link>
                )}
                {showTestimonials && (
                  <Link
                    href={appendTenantQuery("/portal-testimonials", tenant)}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block py-2 text-sm border-b border-soft-line ${
                      isTestimonialsActive ? "text-brass font-bold" : "font-semibold text-ink"
                    }`}
                  >
                    Testimonials
                  </Link>
                )}
                {showContact && (
                  <Link
                    href={appendTenantQuery("/portal-contact", tenant)}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block py-2 text-sm border-b border-soft-line ${
                      isContactActive ? "text-brass font-bold" : "font-semibold text-ink"
                    }`}
                  >
                    Contact
                  </Link>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
