"use client";

import React from "react";
import { ExternalLink, MapPin, X } from "lucide-react";

export function extractGoogleMapsEmbedSrc(raw?: string | null): string {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";

  if (trimmed.includes("<iframe")) {
    const match = trimmed.match(/src=["'](.*?)["']/);
    return match?.[1]?.trim() || "";
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  return "";
}

interface MapPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  embedUrl: string;
}

export function MapPreviewModal({
  isOpen,
  onClose,
  title,
  subtitle,
  embedUrl,
}: MapPreviewModalProps) {
  if (!isOpen || !embedUrl) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/65 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden z-10">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
              <MapPin className="size-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 truncate">
                {title} &mdash; Location Map
              </h3>
              {subtitle && (
                <p className="text-[11px] text-slate-500 truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={embedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
            >
              <ExternalLink className="size-3.5" />
              <span>Open Map</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition cursor-pointer"
              aria-label="Close map preview"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>

        {/* Map Body */}
        <div className="p-4 bg-slate-100">
          <div className="w-full h-[420px] rounded-xl overflow-hidden border border-slate-200 bg-white">
            <iframe
              src={embedUrl}
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title={`Google Map location of ${title}`}
              className="w-full h-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

