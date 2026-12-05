"use client";

import React from "react";
import { ExternalLink, Play } from "lucide-react";
import {
  extractYouTubeVideoId,
  getInstagramEmbedUrl,
  getSocialPlatformLabel,
} from "@/lib/socialMediaUtils";

export interface SocialShowcaseItem {
  id: string;
  title: string;
  subtitle?: string;
  socialMediaUrl: string;
  fallbackImageUrl?: string;
}

interface SocialMediaShowcaseProps {
  items: SocialShowcaseItem[];
  channelUrl?: string;
  eyebrow?: string;
  heading?: string;
  compactSingle?: boolean;
  columns?: 4 | 5;
}

export function SocialMediaShowcase({
  items,
  channelUrl,
  eyebrow = "Video & Social Showcase",
  heading = "Property Walkthroughs & Social Highlights",
  compactSingle = false,
  columns = 4,
}: SocialMediaShowcaseProps) {
  const validItems = items.filter(
    (item) =>
      Boolean(item.socialMediaUrl) &&
      /^https?:\/\//i.test(item.socialMediaUrl.trim()),
  );

  if (validItems.length === 0) return null;

  const rawChannelUrl = channelUrl?.trim() || "";
  const validChannelUrl = rawChannelUrl
    ? /^https?:\/\//i.test(rawChannelUrl)
      ? rawChannelUrl
      : `https://${rawChannelUrl}`
    : "";

  return (
    <section
      className={
        compactSingle
          ? "bg-[#141414] text-white rounded-xl p-5 border border-white/10"
          : "w-full bg-[#141414] text-white py-12 my-12"
      }
    >
      <div
        className={
          compactSingle
            ? "space-y-4"
            : "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6"
        }
      >
        {!compactSingle && (
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-400 block">
                {eyebrow}
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white mt-1">
                {heading}
              </h2>
            </div>
          </div>
        )}

        <div
          className={
            compactSingle
              ? "grid grid-cols-1 max-w-md gap-4 items-stretch"
              : columns === 5
                ? "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 items-stretch"
                : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch"
          }
        >
          {validItems.map((item) => {
            const ytId = extractYouTubeVideoId(item.socialMediaUrl);
            const instaEmbedUrl = getInstagramEmbedUrl(item.socialMediaUrl);
            const platformLabel = getSocialPlatformLabel(item.socialMediaUrl);

            if (ytId || instaEmbedUrl) {
              const iframeSrc = ytId
                ? `https://www.youtube.com/embed/${ytId}?rel=0`
                : instaEmbedUrl!;
              const ctaLabel = ytId
                ? "Watch on YouTube →"
                : "Watch on Instagram →";

              return (
                <div
                  key={item.id}
                  className="bg-[#222225] border border-white/10 rounded-xl overflow-hidden flex flex-col h-full"
                >
                  <div
                    style={{
                      left: 0,
                      width: "100%",
                      height: 0,
                      position: "relative",
                      paddingBottom: "56.25%",
                    }}
                    className="bg-black overflow-hidden"
                  >
                    <iframe
                      src={iframeSrc}
                      title={item.title}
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
                  <div className="p-4 text-center flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-white line-clamp-2 leading-snug">
                        {item.title}
                      </h3>
                      {item.subtitle && (
                        <p className="text-xs text-zinc-400 mt-1 line-clamp-1">
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                    <a
                      href={item.socialMediaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 text-xs font-bold text-amber-400 hover:text-amber-300 transition-colors inline-flex items-center justify-center gap-1"
                    >
                      <span>{ctaLabel}</span>
                    </a>
                  </div>
                </div>
              );
            }

            return (
              <a
                key={item.id}
                href={item.socialMediaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#222225] border border-white/10 hover:border-amber-400/60 rounded-xl overflow-hidden flex flex-col h-full group transition-all"
              >
                <div
                  style={{
                    left: 0,
                    width: "100%",
                    height: 0,
                    position: "relative",
                    paddingBottom: "56.25%",
                  }}
                  className="bg-zinc-900 overflow-hidden"
                >
                  {item.fallbackImageUrl ? (
                    <img
                      src={item.fallbackImageUrl}
                      alt={item.title}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-zinc-800 to-zinc-950 flex items-center justify-center">
                      <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                        {platformLabel}
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/25 group-hover:bg-black/15 transition-colors flex items-center justify-center">
                    <div className="size-12 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg transition-transform duration-200 group-hover:scale-110">
                      <Play className="size-5 fill-current ml-0.5" />
                    </div>
                  </div>
                </div>
                <div className="p-4 text-center flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white line-clamp-2 leading-snug">
                      {item.title}
                    </h3>
                    {item.subtitle && (
                      <p className="text-xs text-zinc-400 mt-1 line-clamp-1">
                        {item.subtitle}
                      </p>
                    )}
                  </div>
                  <div className="mt-3 text-xs font-bold text-amber-400 group-hover:text-amber-300 transition-colors">
                    View Post &rarr;
                  </div>
                </div>
              </a>
            );
          })}
        </div>

        {validChannelUrl && (
          <div className="flex justify-end pt-2">
            <a
              href={validChannelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-brass hover:bg-brass-hover text-paper text-xs font-bold transition-colors shadow-sm"
            >
              <span>Visit YouTube Channel</span>
              <ExternalLink className="size-3.5" />
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
