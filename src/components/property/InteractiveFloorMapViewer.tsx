"use client";

import React, { useEffect, useState } from "react";
import {
  Layers,
  MapPin,
  CheckCircle2,
  Building,
  Info,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
} from "lucide-react";
import { formatFloorOrdinal } from "@/lib/portalUtils";
import {
  getPropertyAreaMeta,
  shouldHideResidentialSpecsSection,
} from "@/lib/propertyFormHelpers";

export interface FloorPlanHotspot {
  id?: string;
  xPercent: number;
  yPercent: number;
  title: string;
  subtitle?: string;
  category?: string;
  status?: string;
}

export interface FloorPlanMapItem {
  floorName: string;
  floorNumber?: number;
  planImageUrl: string;
  roomTitle?: string;
  roomType?: string;
  side?: string;
  view?: string;
  sizeSqFt?: number | string;
  status?: string;
  description?: string;
  features?: string[];
  hotspots?: FloorPlanHotspot[];
}

interface InteractiveFloorMapViewerProps {
  floorPlans: FloorPlanMapItem[];
  defaultPropertyTitle?: string;
  propertyCategory?: string;
  propertyType?: string;
  status?: string;
  carpetArea?: number;
  areaUnit?: string;
  bedrooms?: number;
  bathrooms?: number;
  furnishing?: string;
  facing?: string;
  city?: string;
  address?: string;
  amenities?: string[];
  propertyImages?: string[];
}

export function InteractiveFloorMapViewer({
  floorPlans,
  defaultPropertyTitle = "Unit Plan",
  propertyCategory,
  propertyType = "Unit",
  status = "AVAILABLE",
  carpetArea,
  areaUnit = "Sq. Ft.",
  bedrooms,
  bathrooms,
  furnishing,
  facing,
  city = "Nagpur",
  address,
  amenities = [],
  propertyImages = [],
}: InteractiveFloorMapViewerProps) {
  const [activeFloorIndex, setActiveFloorIndex] = useState(0);
  const [selectedHotspot, setSelectedHotspot] = useState<FloorPlanHotspot | null>(null);
  const [activeThumbnailIndex, setActiveThumbnailIndex] = useState<number | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const safeFloor = floorPlans?.[activeFloorIndex] || floorPlans?.[0];
  const seenUrls = new Set<string>();
  const allThumbnails: Array<{ type: string; url: string; label: string }> = [];
  if (safeFloor?.planImageUrl?.trim()) {
    const u = safeFloor.planImageUrl.trim();
    seenUrls.add(u);
    allThumbnails.push({ type: "map", url: u, label: safeFloor.floorName });
  }
  propertyImages.forEach((img, i) => {
    const u = img?.trim();
    if (u && !seenUrls.has(u)) {
      seenUrls.add(u);
      allThumbnails.push({ type: "photo", url: u, label: `Photo ${i + 1}` });
    }
  });
  const thumbCount = allThumbnails.length;
  const hideResidentialSpecs = shouldHideResidentialSpecsSection(propertyType);
  const areaLabel = getPropertyAreaMeta(propertyType).shortLabel;

  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFullscreen(false);
      } else if (e.key === "ArrowLeft" && thumbCount > 1) {
        setActiveThumbnailIndex((prev) => {
          const cur = prev ?? 0;
          return cur === 0 ? thumbCount - 1 : cur - 1;
        });
      } else if (e.key === "ArrowRight" && thumbCount > 1) {
        setActiveThumbnailIndex((prev) => {
          const cur = prev ?? 0;
          return cur === thumbCount - 1 ? 0 : cur + 1;
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFullscreen, thumbCount]);

  if (!floorPlans || floorPlans.length === 0) {
    return null;
  }

  const currentFloor = floorPlans[activeFloorIndex] || floorPlans[0];
  const hotspots = (currentFloor.hotspots || []).filter(
    (s) => !s.title?.includes("IOT TV") && !s.subtitle?.includes("29489")
  );

  const effectiveThumbIndex =
    activeThumbnailIndex !== null && allThumbnails[activeThumbnailIndex]
      ? activeThumbnailIndex
      : 0;
  const activeDisplayUrl = allThumbnails[effectiveThumbIndex]?.url || "";

  const handlePrevSlide = () => {
    setActiveThumbnailIndex((prev) => {
      const cur = prev ?? 0;
      return cur === 0 ? allThumbnails.length - 1 : cur - 1;
    });
  };

  const handleNextSlide = () => {
    setActiveThumbnailIndex((prev) => {
      const cur = prev ?? 0;
      return cur === allThumbnails.length - 1 ? 0 : cur + 1;
    });
  };

  return (
    <div
      className="bg-card-white border-2 shadow-hard-brass my-6"
      style={{ borderColor: "var(--ink-green, #0e3b2e)" }}
    >
      {/* Top Header with Multi-Floor Tabs */}
      <div
        className="text-paper px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-b"
        style={{
          backgroundColor: "var(--deep-green, #0b2d22)",
          borderColor: "var(--ink-green, #0e3b2e)",
          color: "var(--paper, #f6f2ea)",
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className="size-8 flex items-center justify-center font-bold border"
            style={{
              backgroundColor: "var(--ink-green, #0e3b2e)",
              borderColor: "var(--brass, #b5822c)",
              color: "var(--brass, #b5822c)",
            }}
          >
            <Layers className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <div>
            <span
              className="text-[10px] font-bold uppercase tracking-widest block"
              style={{ color: "var(--brass, #b5822c)" }}
            >
              03 &mdash; Architectural Blueprint
            </span>
            <h3 className="font-serif font-bold text-base sm:text-lg text-paper">
              Interactive Floor Blueprint &amp; Inspection
            </h3>
          </div>
        </div>

        {/* Floor Switcher Tabs */}
        {floorPlans.length > 1 && (
          <div
            className="flex items-center gap-1.5 overflow-x-auto p-1 border"
            style={{
              backgroundColor: "var(--ink-green, #0e3b2e)",
              borderColor: "rgba(255,255,255,0.2)",
            }}
          >
            {floorPlans.map((floor, idx) => {
              const isActive = idx === activeFloorIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setActiveFloorIndex(idx);
                    setSelectedHotspot(null);
                    setActiveThumbnailIndex(null);
                  }}
                  className={`px-3 py-1 text-xs font-bold uppercase tracking-wider transition-all border ${
                    isActive
                      ? "bg-brass text-paper border-brass"
                      : "text-line/80 border-transparent hover:text-paper hover:bg-deep-green"
                  }`}
                >
                  {floor.floorName || formatFloorOrdinal(floor.floorNumber || idx)}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main split grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[520px]">
        {/* Left Column: Property Overview & Amenities */}
        <div className="lg:col-span-5 p-6 sm:p-7 bg-paper/60 border-r border-line flex flex-col justify-between space-y-6">
          <div className="space-y-6">
            <div>
              <div className="text-[10px] font-bold text-brass tracking-widest uppercase mb-1">
                {currentFloor.floorName ? `${currentFloor.floorName} Specification` : "Unit Layout"}
              </div>
              <h2 className="font-serif text-2xl font-bold text-ink-green tracking-tight">
                {defaultPropertyTitle}
              </h2>
              <div className="flex items-center gap-2 mt-2">
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-card-white text-ink-green border border-ink-green">
                  {status}
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-brass text-paper">
                  {propertyType}
                </span>
              </div>
              {(city || address) && (
                <p className="text-xs text-muted-ink flex items-center gap-1 mt-2">
                  <MapPin className="w-3.5 h-3.5 text-brass shrink-0" strokeWidth={1.5} />
                  <span>{address ? `${address}, ` : ""}{city}</span>
                </p>
              )}
            </div>

            {/* Property Overview */}
            <div>
              <h4 className="text-[11px] font-bold text-ink uppercase tracking-wider mb-2.5 pb-1 border-b border-line">
                Property Overview
              </h4>
              <dl className="grid grid-cols-2 gap-2 text-xs">
                {carpetArea && (
                  <div className="bg-card-white p-2.5 border border-line">
                    <dt className="text-muted-ink text-[10px] uppercase font-semibold">{areaLabel}</dt>
                    <dd className="font-bold text-ink mt-0.5">{carpetArea} {areaUnit}</dd>
                  </div>
                )}
                {propertyType && (
                  <div className="bg-card-white p-2.5 border border-line">
                    <dt className="text-muted-ink text-[10px] uppercase font-semibold">Property Type</dt>
                    <dd className="font-bold text-ink mt-0.5">{propertyType}</dd>
                  </div>
                )}
                {!hideResidentialSpecs && bedrooms !== undefined && bedrooms !== null && (
                  <div className="bg-card-white p-2.5 border border-line">
                    <dt className="text-muted-ink text-[10px] uppercase font-semibold">Bedrooms</dt>
                    <dd className="font-bold text-ink mt-0.5">{bedrooms} BHK</dd>
                  </div>
                )}
                {!hideResidentialSpecs && bathrooms !== undefined && bathrooms !== null && (
                  <div className="bg-card-white p-2.5 border border-line">
                    <dt className="text-muted-ink text-[10px] uppercase font-semibold">Bathrooms</dt>
                    <dd className="font-bold text-ink mt-0.5">{bathrooms} Baths</dd>
                  </div>
                )}
                {!hideResidentialSpecs && furnishing && (
                  <div className="bg-card-white p-2.5 border border-line">
                    <dt className="text-muted-ink text-[10px] uppercase font-semibold">Furnishing</dt>
                    <dd className="font-bold text-ink mt-0.5">{furnishing}</dd>
                  </div>
                )}
                {facing && (
                  <div className="bg-card-white p-2.5 border border-line">
                    <dt className="text-muted-ink text-[10px] uppercase font-semibold">Facing</dt>
                    <dd className="font-bold text-ink mt-0.5">{facing} Facing</dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Features & Amenities */}
            {!hideResidentialSpecs && (
              <div>
                <h4 className="text-[11px] font-bold text-ink uppercase tracking-wider mb-2.5 pb-1 border-b border-line">
                  Features &amp; Amenities
                </h4>
                <div className="grid grid-cols-2 gap-1.5">
                  {(amenities.length > 0
                    ? amenities.slice(0, 10)
                    : [
                        "Balcony",
                        "Air Conditioning",
                        "Power Backup",
                        "Living Room",
                        "Dining Area",
                        "Spacious Wardrobes",
                        "Private Parking",
                        "24/7 Security",
                      ]
                  ).map((feat, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 text-xs font-medium text-ink bg-card-white px-2.5 py-1.5 border border-line"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-brass shrink-0" strokeWidth={1.5} />
                      <span className="truncate">{feat}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Floor Blueprint Image Canvas */}
        <div className="lg:col-span-7 p-6 flex flex-col justify-between bg-card-white">
          <div className="relative w-full aspect-[4/3] max-h-[480px] bg-paper border-2 border-line overflow-hidden flex items-center justify-center">
            {/* Blueprint border canvas */}
            <div className="absolute inset-0 pointer-events-none border border-line" />

            {activeDisplayUrl ? (
              <>
                <img
                  src={activeDisplayUrl}
                  alt={currentFloor.floorName}
                  onClick={() => setIsFullscreen(true)}
                  className="w-full h-full object-contain select-none p-4 relative z-10 cursor-zoom-in"
                />

                <button
                  type="button"
                  onClick={() => setIsFullscreen(true)}
                  aria-label="Open fullscreen blueprint preview"
                  title="Full Screen Preview"
                  className="absolute top-2.5 right-2.5 z-20 px-2.5 py-1.5 rounded-lg bg-black/65 hover:bg-black/85 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 border border-white/20 transition cursor-pointer"
                >
                  <Maximize2 className="size-3.5" />
                  <span>Full Screen</span>
                </button>
              </>
            ) : (
              <div className="p-8 text-center text-muted-ink relative z-10 flex flex-col items-center justify-center gap-2">
                <Building className="size-10 text-brass/70" strokeWidth={1.5} />
                <p className="text-xs font-semibold text-ink-green">
                  No blueprint or property image uploaded
                </p>
              </div>
            )}

            {allThumbnails.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevSlide}
                  aria-label="Previous blueprint image"
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-20 size-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center shadow-lg border border-white/20 transition cursor-pointer"
                >
                  <ChevronLeft className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNextSlide}
                  aria-label="Next blueprint image"
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-20 size-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center shadow-lg border border-white/20 transition cursor-pointer"
                >
                  <ChevronRight className="size-5" />
                </button>
              </>
            )}

            {/* Blueprint watermark */}
            <div className="absolute bottom-2 right-2 z-10 px-2 py-0.5 bg-ink-green text-brass text-[9px] font-mono uppercase tracking-widest border border-brass pointer-events-none">
              Blueprint Scale 1:100
            </div>
          </div>

          {/* Helper notice */}
          <div className="mt-3 flex items-center justify-between text-[11px] text-muted-ink">
            <span className="flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-brass shrink-0" strokeWidth={1.5} />
              <span>Architectural line plan verified under municipal building bylaws.</span>
            </span>
            <span className="font-mono text-[10px] text-ink-green font-bold">
              {currentFloor.floorName || "Ground Floor"}
            </span>
          </div>

          {/* Thumbnail Gallery Strip at Bottom */}
          {allThumbnails.length > 1 && (
            <div className="mt-4 pt-3 border-t border-line flex items-center gap-2 overflow-x-auto pb-1">
              {allThumbnails.map((thumb, idx) => {
                const isSelected =
                  activeThumbnailIndex === idx ||
                  (activeThumbnailIndex === null && idx === 0);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveThumbnailIndex(idx)}
                    className={`relative shrink-0 size-14 border-2 transition-all overflow-hidden ${
                      isSelected
                        ? "border-brass shadow-hard-green-sm"
                        : "border-line hover:border-ink-green opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={thumb.url}
                      alt={thumb.label}
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Full-Screen Blueprint Lightbox */}
      {isFullscreen && (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4 sm:p-6">
          <div className="flex items-center justify-between gap-4 text-white">
            <div className="text-sm font-semibold truncate">
              {defaultPropertyTitle} &mdash; {currentFloor.floorName}
              {allThumbnails.length > 1 && (
                <span className="ml-2 text-xs text-white/70 font-normal">
                  ({effectiveThumbIndex + 1} / {allThumbnails.length})
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              aria-label="Close fullscreen blueprint preview"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            >
              <X className="size-5" />
            </button>
          </div>

          <div
            className="relative flex-1 flex items-center justify-center my-4 min-h-0"
            onClick={() => setIsFullscreen(false)}
          >
            <img
              src={activeDisplayUrl}
              alt={`${currentFloor.floorName} - Fullscreen`}
              onClick={(e) => e.stopPropagation()}
              className="max-w-full max-h-full object-contain rounded-lg shadow-2xl bg-white/5"
            />

            {allThumbnails.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePrevSlide();
                  }}
                  aria-label="Previous fullscreen blueprint"
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 size-11 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center border border-white/25 transition cursor-pointer"
                >
                  <ChevronLeft className="size-6" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNextSlide();
                  }}
                  aria-label="Next fullscreen blueprint"
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 size-11 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center border border-white/25 transition cursor-pointer"
                >
                  <ChevronRight className="size-6" />
                </button>
              </>
            )}
          </div>

          {allThumbnails.length > 1 && (
            <div className="flex items-center justify-center gap-2 overflow-x-auto pb-1">
              {allThumbnails.map((thumb, idx) => (
                <button
                  key={`fs-fp-${idx}`}
                  type="button"
                  onClick={() => setActiveThumbnailIndex(idx)}
                  className={`shrink-0 size-14 rounded overflow-hidden border-2 transition cursor-pointer ${
                    idx === effectiveThumbIndex
                      ? "border-amber-400 opacity-100"
                      : "border-white/20 opacity-60 hover:opacity-100"
                  }`}
                >
                  <img
                    src={thumb.url}
                    alt={thumb.label}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
