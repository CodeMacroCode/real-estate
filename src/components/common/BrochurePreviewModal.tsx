"use client";

import React from "react";
import { Download, ExternalLink, FileText, X } from "lucide-react";
import { isPdfAsset, withDownloadQuery } from "@/lib/uploadWithProgress";

interface BrochurePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  brochureUrl: string;
  mimeType?: string;
}

export function BrochurePreviewModal({
  isOpen,
  onClose,
  title,
  brochureUrl,
  mimeType,
}: BrochurePreviewModalProps) {
  if (!isOpen || !brochureUrl) return null;

  const isPdf = isPdfAsset(brochureUrl, mimeType);
  const downloadHref = withDownloadQuery(brochureUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/65 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden z-10">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <div className="flex items-center gap-2 min-w-0">
            <div className="size-8 rounded-lg bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center shrink-0">
              <FileText className="size-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 truncate">
                {title} &mdash; Brochure
              </h3>
              <p className="text-[11px] text-slate-500">
                {isPdf ? "PDF Document Preview" : "Image Brochure Preview"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={downloadHref}
              download
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition"
            >
              <Download className="size-3.5" />
              <span>Download</span>
            </a>
            <a
              href={brochureUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
              title="Open in new tab"
            >
              <ExternalLink className="size-3.5" />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Close brochure preview"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto bg-slate-100 p-4 flex items-center justify-center min-h-[420px]">
          {isPdf ? (
            <iframe
              src={brochureUrl}
              title={`${title} Brochure PDF`}
              className="w-full h-[68vh] rounded-lg border border-slate-200 bg-white"
            />
          ) : (
            <img
              src={brochureUrl}
              alt={`${title} Brochure`}
              className="max-w-full max-h-[68vh] object-contain rounded-lg shadow-sm border border-slate-200 bg-white"
            />
          )}
        </div>
      </div>
    </div>
  );
}
