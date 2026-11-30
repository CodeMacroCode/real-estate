"use client";

import React, { useState } from "react";
import { ExternalLink, Play, X } from "lucide-react";
import {
  extractYouTubeVideoId,
  getSocialPlatformLabel,
  getYouTubeThumbnailUrl,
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
  heading?: string;
  compactSingle?: boolean;
}

export function SocialMediaShowcase({
  items,
  channelUrl,
  heading = "Property Walkthroughs & Social Highlights",
  compactSingle = false,
}: SocialMediaShowcaseProps) {
  const [activeVideo, setActiveVideo] = useState<{
    title: string;
    youtubeId: string;
    originalUrl: string;
  } | null>(null);

  const validItems = items.filter(
    (item) =>
      Boolean(item.socialMediaUrl) &&
      /^https?:\/\//i.test(item.socialMediaUrl.trim()),
  );

  if (validItems.length === 0) return null;

  const validChannelUrl =
    channelUrl && /^https?:\/\//i.test(channelUrl.trim())
      ? channelUrl.trim()
      : "";

  return (
    <section
      className={
        compactSingle
          ? "bg-[#141414] text-white rounded-xl p-5 border border-white/10"
          : "w-full bg-[#141414] text-white py-12 my-12"
      }
    >
      <div className={compactSingle ? "space-y-4" : "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6"}>
        {!compactSingle && (
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-400 block">
                Video &amp; Social Showcase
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
              ? "grid grid-cols-1 max-w-sm gap-4"
              : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
          }
        >
          {validItems.map((item) => {
            const ytId = extractYouTubeVideoId(item.socialMediaUrl);
            const thumbSrc = ytId
              ? getYouTubeThumbnailUrl(ytId)
              : item.fallbackImageUrl || "";
            const platformLabel = getSocialPlatformLabel(item.socialMediaUrl);
            const ctaText = ytId ? "Watch Video →" : "View Post →";

            const cardBody = (
              <>
                <div className="relative aspect-video w-full overflow-hidden bg-zinc-900">
                  {thumbSrc ? (
                    <img
                      src={thumbSrc}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-zinc-800 to-zinc-950 flex items-center justify-center">
                      <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                        {platformLabel}
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/25 group-hover:bg-black/15 transition-colors flex items-center justify-center">
                    <div
                      className={`flex items-center justify-center shadow-lg transition-transform duration-200 group-hover:scale-110 ${
                        ytId
                          ? "w-14 h-10 rounded-xl bg-[#FF0000] text-white"
                          : "size-12 rounded-full bg-amber-400 text-slate-950"
                      }`}
                    >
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
                    {ctaText}
                  </div>
                </div>
              </>
            );

            if (ytId) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setActiveVideo({
                      title: item.title,
                      youtubeId: ytId,
                      originalUrl: item.socialMediaUrl,
                    })
                  }
                  className="bg-[#222225] border border-white/10 hover:border-amber-400/60 rounded-xl overflow-hidden flex flex-col text-left group transition-all cursor-pointer"
                >
                  {cardBody}
                </button>
              );
            }

            return (
              <a
                key={item.id}
                href={item.socialMediaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#222225] border border-white/10 hover:border-amber-400/60 rounded-xl overflow-hidden flex flex-col group transition-all"
              >
                {cardBody}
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
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FACC15] hover:bg-[#eab308] text-slate-950 text-xs font-bold transition-colors shadow-md"
            >
              <span>View YouTube Channel</span>
              <ExternalLink className="size-3.5" />
            </a>
          </div>
        )}
      </div>

      {/* Embedded YouTube Player Modal */}
      {activeVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-xs"
            onClick={() => setActiveVideo(null)}
          />
          <div className="relative bg-[#18181b] border border-white/15 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl z-10">
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-3">
              <h4 className="text-sm font-bold text-white truncate">
                {activeVideo.title}
              </h4>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={activeVideo.originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white text-xs font-semibold"
                >
                  <span>Open on YouTube</span>
                  <ExternalLink className="size-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setActiveVideo(null)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                  aria-label="Close video player"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>
            <div className="aspect-video w-full bg-black">
              <iframe
                src={`https://www.youtube.com/embed/${activeVideo.youtubeId}?autoplay=1`}
                title={activeVideo.title}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
