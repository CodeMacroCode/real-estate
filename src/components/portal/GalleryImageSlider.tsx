"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";

interface GalleryImageSliderProps {
  images: string[];
  title: string;
  badgeText?: string;
}

export function GalleryImageSlider({
  images,
  title,
  badgeText = "Site Overview",
}: GalleryImageSliderProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const count = images?.length || 0;
  const safeIndex = activeIndex >= count ? 0 : activeIndex;
  const hasMultiple = count > 1;

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? count - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === count - 1 ? 0 : prev + 1));
  };

  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFullscreen(false);
      } else if (e.key === "ArrowLeft" && count > 1) {
        setActiveIndex((prev) => (prev === 0 ? count - 1 : prev - 1));
      } else if (e.key === "ArrowRight" && count > 1) {
        setActiveIndex((prev) => (prev === count - 1 ? 0 : prev + 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFullscreen, count]);

  if (!images || count === 0) return null;

  return (
    <>
      <div className="bg-card-white border border-line p-4 space-y-3">
        <div className="aspect-[16/9] w-full bg-paper border border-line overflow-hidden relative group">
          <img
            src={images[safeIndex]}
            alt={`${title} - Image ${safeIndex + 1}`}
            onClick={() => setIsFullscreen(true)}
            className="w-full h-full object-cover transition-opacity duration-200 cursor-zoom-in"
          />

          <div className="absolute top-2.5 left-2.5 px-2.5 py-0.5 bg-ink-green text-paper text-[10px] font-bold uppercase tracking-wider border border-brass pointer-events-none">
            {badgeText}
          </div>

          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            aria-label="Open fullscreen image preview"
            title="Full Screen Preview"
            className="absolute bottom-2.5 right-2.5 px-2.5 py-1.5 rounded-lg bg-black/65 hover:bg-black/85 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 border border-white/20 transition cursor-pointer"
          >
            <Maximize2 className="size-3.5" />
            <span>Full Screen</span>
          </button>

          {hasMultiple && (
            <>
              <div className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded bg-black/65 text-white text-[11px] font-semibold pointer-events-none">
                {safeIndex + 1} / {count}
              </div>

              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous image"
                className="absolute left-3 top-1/2 -translate-y-1/2 size-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center shadow-lg border border-white/20 transition cursor-pointer"
              >
                <ChevronLeft className="size-5" />
              </button>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Next image"
                className="absolute right-3 top-1/2 -translate-y-1/2 size-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center shadow-lg border border-white/20 transition cursor-pointer"
              >
                <ChevronRight className="size-5" />
              </button>
            </>
          )}
        </div>

        {hasMultiple && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {images.map((imgUrl, i) => (
              <button
                key={`${imgUrl}-${i}`}
                type="button"
                onClick={() => setActiveIndex(i)}
                aria-label={`View image ${i + 1}`}
                className={`shrink-0 size-16 overflow-hidden bg-paper transition cursor-pointer ${
                  i === safeIndex
                    ? "border-2 border-ink-green ring-2 ring-brass/40"
                    : "border border-line opacity-75 hover:opacity-100"
                }`}
              >
                <img
                  src={imgUrl}
                  alt={`Gallery photo ${i + 1}`}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Full-Screen Lightbox Preview */}
      {isFullscreen && (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4 sm:p-6">
          <div className="flex items-center justify-between gap-4 text-white">
            <div className="text-sm font-semibold truncate">
              {title}
              {hasMultiple && (
                <span className="ml-2 text-xs text-white/70 font-normal">
                  ({safeIndex + 1} / {count})
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              aria-label="Close fullscreen preview"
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
              src={images[safeIndex]}
              alt={`${title} - Fullscreen ${safeIndex + 1}`}
              onClick={(e) => e.stopPropagation()}
              className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
            />

            {hasMultiple && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePrev();
                  }}
                  aria-label="Previous fullscreen image"
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 size-11 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center border border-white/25 transition cursor-pointer"
                >
                  <ChevronLeft className="size-6" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNext();
                  }}
                  aria-label="Next fullscreen image"
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 size-11 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center border border-white/25 transition cursor-pointer"
                >
                  <ChevronRight className="size-6" />
                </button>
              </>
            )}
          </div>

          {hasMultiple && (
            <div className="flex items-center justify-center gap-2 overflow-x-auto pb-1">
              {images.map((imgUrl, i) => (
                <button
                  key={`fs-${imgUrl}-${i}`}
                  type="button"
                  onClick={() => setActiveIndex(i)}
                  className={`shrink-0 size-14 rounded overflow-hidden border-2 transition cursor-pointer ${
                    i === safeIndex
                      ? "border-amber-400 opacity-100"
                      : "border-white/20 opacity-60 hover:opacity-100"
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`Thumbnail ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
