"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Play,
  Quote,
  X,
  ExternalLink,
  ArrowRight,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { FaYoutube, FaInstagram } from "react-icons/fa6";
import {
  extractYouTubeVideoId,
  getYouTubeThumbnailUrl,
  getInstagramEmbedUrl,
  getSocialPlatformLabel,
} from "@/lib/socialMediaUtils";
import { appendTenantQuery } from "@/lib/portalUtils";

export interface TestimonialItem {
  name: string;
  designation?: string;
  company?: string;
  description: string;
  details?: string;
  videoUrl?: string;
  imageUrl?: string;
  cardStyle?: "auto" | "video" | "dark_quote" | "split_accent";
}

interface PortalTestimonialsClientProps {
  agencyBranding?: {
    adminId: string;
    agencyName: string;
    agencySlug: string;
    customDomain?: string;
    settings?: any;
  } | null;
}

function getInitials(name?: string) {
  if (!name) return "CL";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CL";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatRoleLine(designation?: string, company?: string) {
  const d = designation?.trim();
  const c = company?.trim();
  if (d && c) return `${d} · ${c}`;
  return d || c || "Verified Client";
}

export function PortalTestimonialsClient({
  agencyBranding,
}: PortalTestimonialsClientProps) {
  const agency = agencyBranding?.agencySlug || undefined;
  const adminId = agencyBranding?.adminId || undefined;
  const tenant = agencyBranding?.customDomain
    ? {}
    : agency
      ? { agency }
      : adminId
        ? { adminId }
        : {};

  const settings = agencyBranding?.settings;
  const displayName =
    settings?.branding?.companyName ||
    agencyBranding?.agencyName ||
    "Real Estate Agency";

  const rawTestimonials: TestimonialItem[] = useMemo(() => {
    const list = Array.isArray(settings?.testimonials)
      ? settings.testimonials
      : [];
    return list.filter(
      (item: any) =>
        item &&
        (item.name?.trim() || item.description?.trim() || item.videoUrl?.trim()),
    );
  }, [settings?.testimonials]);

  const [filter, setFilter] = useState<"all" | "video" | "written">("all");
  const [activeTestimonial, setActiveTestimonial] =
    useState<TestimonialItem | null>(null);

  const hasVideos = rawTestimonials.some((t) => Boolean(t.videoUrl?.trim()));
  const hasWritten = rawTestimonials.some((t) => !t.videoUrl?.trim());

  const filteredTestimonials = useMemo(() => {
    if (filter === "video") {
      return rawTestimonials.filter((t) => Boolean(t.videoUrl?.trim()));
    }
    if (filter === "written") {
      return rawTestimonials.filter((t) => !t.videoUrl?.trim());
    }
    return rawTestimonials;
  }, [rawTestimonials, filter]);

  const resolveStyle = (
    item: TestimonialItem,
    index: number,
  ): "video" | "dark_quote" | "split_accent" => {
    if (
      item.cardStyle === "video" ||
      item.cardStyle === "dark_quote" ||
      item.cardStyle === "split_accent"
    ) {
      return item.cardStyle;
    }
    const pattern: Array<"video" | "dark_quote" | "split_accent"> = [
      "video",
      "dark_quote",
      "split_accent",
    ];
    const picked = pattern[index % 3];
    if (picked === "video" && !item.videoUrl?.trim() && !item.imageUrl?.trim()) {
      return "dark_quote";
    }
    return picked;
  };

  const renderPlatformBadge = (url?: string) => {
    if (!url) return null;
    const lower = url.toLowerCase();
    if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-600 text-white shadow-xs">
          <FaYoutube className="size-3" />
          YouTube
        </span>
      );
    }
    if (lower.includes("instagram.com") || lower.includes("instagr.am")) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gradient-to-r from-pink-600 to-amber-500 text-white shadow-xs">
          <FaInstagram className="size-3" />
          Instagram
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-ink-green text-paper shadow-xs">
        <Play className="size-2.5" />
        Video
      </span>
    );
  };

  return (
    <div className="py-4 sm:py-6 min-h-[70vh] bg-paper">
      {/* Editorial Hero Header */}
      <section className="pb-6 sm:pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider bg-brass text-paper shadow-2xs">
              <Sparkles className="size-3" />
              Success Stories
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-ink-green tracking-tight mt-3.5 leading-[1.14]">
              Client Testimonials That Speak Volumes
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-muted-ink leading-relaxed max-w-2xl">
              Dive into the tapestry of experiences shared by homeowners,
              investors, and partners who walked the journey with {displayName}{" "}
              &mdash; where trust and satisfaction find their voice.
            </p>
          </div>

          {/* Filter Pills */}
          {rawTestimonials.length > 0 && hasVideos && hasWritten && (
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              {[
                { id: "all" as const, label: `All Stories (${rawTestimonials.length})` },
                {
                  id: "video" as const,
                  label: "YouTube & Instagram Stories",
                },
                { id: "written" as const, label: "Written Reviews" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer border ${
                    filter === tab.id
                      ? "bg-ink-green text-paper border-ink-green shadow-xs"
                      : "bg-card-white text-ink border-line hover:border-brass"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Testimonials Showcase Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {filteredTestimonials.length === 0 ? (
          <div className="bg-card-white border border-line rounded-2xl p-10 sm:p-14 text-center max-w-2xl mx-auto shadow-xs">
            <div className="size-12 rounded-full bg-paper border border-line flex items-center justify-center mx-auto mb-4 text-brass">
              <Quote className="size-5" />
            </div>
            <h2 className="font-serif text-2xl font-bold text-ink-green">
              Client Stories Coming Soon
            </h2>
            <p className="text-sm text-muted-ink mt-2 leading-relaxed">
              {displayName} is curating verified homeowner walkthroughs and
              client reviews. Explore our active properties or connect with our
              advisory team directly.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={appendTenantQuery("/portal-listings", tenant)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-wider bg-ink-green text-paper border border-brass hover:bg-deep-green transition"
              >
                Explore Properties
                <ArrowRight className="size-3.5" />
              </Link>
              <Link
                href={appendTenantQuery("/portal-contact", tenant)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-wider bg-paper text-ink-green border border-line hover:border-brass transition"
              >
                Contact Advisory
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch">
            {filteredTestimonials.map((item, idx) => {
              const style = resolveStyle(item, idx);
              const ytId = extractYouTubeVideoId(item.videoUrl);
              const thumbUrl =
                item.imageUrl?.trim() ||
                (ytId ? getYouTubeThumbnailUrl(ytId) : "");
              const roleLine = formatRoleLine(item.designation, item.company);
              const hasVideoLink = Boolean(item.videoUrl?.trim());

              if (style === "video") {
                return (
                  <article
                    key={`${item.name}-${idx}`}
                    onClick={() => setActiveTestimonial(item)}
                    className="group relative rounded-3xl overflow-hidden border border-line bg-ink-green min-h-[380px] flex flex-col justify-between shadow-sm hover:shadow-xl transition-all cursor-pointer"
                  >
                    {/* Background Media */}
                    {thumbUrl ? (
                      <img
                        src={thumbUrl}
                        alt={item.name || "Client Testimonial"}
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-ink-green via-deep-green to-slate-900" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/20" />

                    {/* Top Badge & Description Snippet */}
                    <div className="relative z-10 p-5 flex items-start justify-between gap-2">
                      {hasVideoLink ? (
                        renderPlatformBadge(item.videoUrl)
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/90 text-ink-green">
                          <CheckCircle2 className="size-3 text-brass" />
                          Verified Client
                        </span>
                      )}
                      {item.details && (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-black/55 text-white/90 backdrop-blur-xs line-clamp-1 max-w-[180px]">
                          {item.details}
                        </span>
                      )}
                    </div>

                    {/* Center Quote Preview when no thumbnail */}
                    {!thumbUrl && item.description && (
                      <div className="relative z-10 px-6 my-auto">
                        <Quote className="size-6 text-brass mb-2 opacity-80" />
                        <p className="text-sm text-white/95 leading-relaxed line-clamp-5">
                          &ldquo;{item.description}&rdquo;
                        </p>
                      </div>
                    )}

                    {/* Bottom Floating Pill + Description */}
                    <div className="relative z-10 p-5 space-y-3">
                      {thumbUrl && item.description && (
                        <p className="text-xs text-white/95 line-clamp-2 px-1.5 leading-relaxed drop-shadow-xs">
                          &ldquo;{item.description}&rdquo;
                        </p>
                      )}
                      <div className="bg-white/95 backdrop-blur-xs rounded-full p-2 pr-4 flex items-center gap-3 shadow-md group-hover:bg-white transition">
                        <span className="size-10 rounded-full bg-ink-green text-paper flex items-center justify-center shrink-0 shadow-xs group-hover:bg-brass transition-colors">
                          {hasVideoLink ? (
                            <Play className="size-4 fill-current ml-0.5" />
                          ) : (
                            <Quote className="size-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {item.name || "Verified Client"}
                          </div>
                          <div className="text-[11px] text-slate-600 truncate">
                            {roleLine}
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              }

              if (style === "dark_quote") {
                return (
                  <article
                    key={`${item.name}-${idx}`}
                    onClick={() => setActiveTestimonial(item)}
                    className="group rounded-3xl p-6 sm:p-7 bg-deep-green text-paper border border-ink-green/30 min-h-[380px] flex flex-col justify-between shadow-sm hover:shadow-xl transition-all cursor-pointer"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <Quote className="size-6 text-brass/90 shrink-0" />
                        {hasVideoLink && renderPlatformBadge(item.videoUrl)}
                      </div>

                      <p className="text-sm sm:text-[15px] text-paper/95 leading-relaxed">
                        {item.description}
                      </p>

                      {item.details && (
                        <div className="pt-2">
                          <span className="inline-block px-3 py-1 rounded-full text-[11px] font-medium bg-white/10 text-paper/90 border border-white/15">
                            {item.details}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="pt-5 mt-5 border-t border-white/15 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {thumbUrl ? (
                          <img
                            src={thumbUrl}
                            alt={item.name || "Client"}
                            className="size-10 rounded-full object-cover border border-brass/60 shrink-0"
                          />
                        ) : (
                          <div className="size-10 rounded-full bg-brass text-paper font-bold text-xs flex items-center justify-center shrink-0">
                            {getInitials(item.name)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-paper truncate">
                            {item.name || "Verified Client"}
                          </div>
                          <div className="text-[11px] text-paper/75 truncate">
                            {roleLine}
                          </div>
                        </div>
                      </div>

                      {hasVideoLink && (
                        <span className="size-9 rounded-full bg-white/10 group-hover:bg-brass text-paper flex items-center justify-center shrink-0 transition">
                          <Play className="size-3.5 fill-current ml-0.5" />
                        </span>
                      )}
                    </div>
                  </article>
                );
              }

              // style === "split_accent"
              return (
                <article
                  key={`${item.name}-${idx}`}
                  onClick={() => setActiveTestimonial(item)}
                  className="group rounded-3xl overflow-hidden border border-line bg-brass text-paper min-h-[380px] flex flex-col shadow-sm hover:shadow-xl transition-all cursor-pointer"
                >
                  {/* Top Portrait / Video Preview */}
                  <div className="relative h-52 bg-slate-200 overflow-hidden shrink-0">
                    {thumbUrl ? (
                      <img
                        src={thumbUrl}
                        alt={item.name || "Client"}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-ink-green to-deep-green flex items-center justify-center">
                        <span className="font-serif text-4xl font-bold text-paper/85">
                          {getInitials(item.name)}
                        </span>
                      </div>
                    )}
                    {hasVideoLink && (
                      <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                        <span className="size-12 rounded-full bg-white/95 text-ink-green flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                          <Play className="size-5 fill-current ml-0.5" />
                        </span>
                      </div>
                    )}
                    {hasVideoLink && (
                      <div className="absolute top-3 left-3">
                        {renderPlatformBadge(item.videoUrl)}
                      </div>
                    )}
                  </div>

                  {/* Bottom Accent Panel */}
                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <p className="text-sm text-paper leading-relaxed line-clamp-5 font-medium">
                        {item.description}
                      </p>
                      {item.details && (
                        <p className="text-[11px] text-paper/90 bg-black/15 px-2.5 py-1 rounded-md inline-block">
                          {item.details}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-white/20">
                      <div className="text-sm font-bold text-paper">
                        {item.name || "Verified Client"}
                      </div>
                      <div className="text-[11px] text-paper/85">
                        {roleLine}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Interactive Story & Video Modal */}
      {activeTestimonial && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveTestimonial(null)}
        >
          <div
            className="bg-card-white border border-line rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-line bg-paper flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-serif text-lg font-bold text-ink-green truncate">
                  {activeTestimonial.name || "Client Testimonial"}
                </h3>
                <p className="text-xs text-muted-ink truncate">
                  {formatRoleLine(
                    activeTestimonial.designation,
                    activeTestimonial.company,
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTestimonial(null)}
                className="p-1.5 rounded-lg text-muted-ink hover:text-ink hover:bg-line/40 transition cursor-pointer"
                aria-label="Close modal"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {(() => {
                const videoUrl = activeTestimonial.videoUrl?.trim();
                if (!videoUrl) return null;

                const ytId = extractYouTubeVideoId(videoUrl);
                if (ytId) {
                  return (
                    <div className="aspect-video w-full rounded-xl overflow-hidden bg-black border border-line">
                      <iframe
                        src={`https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0`}
                        title={activeTestimonial.name || "YouTube Testimonial"}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full border-0"
                      />
                    </div>
                  );
                }

                const igEmbed = getInstagramEmbedUrl(videoUrl);
                if (igEmbed) {
                  return (
                    <div className="w-full rounded-xl overflow-hidden bg-paper border border-line">
                      <iframe
                        src={igEmbed}
                        title={
                          activeTestimonial.name || "Instagram Testimonial"
                        }
                        className="w-full h-[440px] border-0"
                        allowFullScreen
                      />
                    </div>
                  );
                }

                return (
                  <a
                    href={videoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-ink-green text-paper text-xs font-bold hover:bg-deep-green transition"
                  >
                    <ExternalLink className="size-4" />
                    Watch {getSocialPlatformLabel(videoUrl)}
                  </a>
                );
              })()}

              {activeTestimonial.description && (
                <div className="bg-paper border border-line rounded-xl p-4">
                  <Quote className="size-4 text-brass mb-1.5" />
                  <p className="text-sm text-ink leading-relaxed whitespace-pre-line">
                    {activeTestimonial.description}
                  </p>
                </div>
              )}

              {activeTestimonial.details && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-ink-green/5 border border-ink-green/15 rounded-lg px-3.5 py-2.5 text-ink-green font-medium">
                  <span>{activeTestimonial.details}</span>
                </div>
              )}

              {activeTestimonial.videoUrl?.trim() && (
                <div className="flex justify-end">
                  <a
                    href={activeTestimonial.videoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-brass hover:underline"
                  >
                    <ExternalLink className="size-3.5" />
                    Open Original {getSocialPlatformLabel(activeTestimonial.videoUrl)}
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
