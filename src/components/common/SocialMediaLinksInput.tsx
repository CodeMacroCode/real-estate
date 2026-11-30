"use client";

import React, { useState } from "react";
import { Plus, X, Link2 } from "lucide-react";
import {
  MAX_SOCIAL_MEDIA_LINKS,
  getSocialPlatformLabel,
} from "@/lib/socialMediaUtils";

interface SocialMediaLinksInputProps {
  value: string[];
  onChange: (next: string[]) => void;
  accentColor?: "blue" | "indigo";
  maxLinks?: number;
}

export function SocialMediaLinksInput({
  value,
  onChange,
  accentColor = "blue",
  maxLinks = MAX_SOCIAL_MEDIA_LINKS,
}: SocialMediaLinksInputProps) {
  const [draft, setDraft] = useState("");
  const isAtLimit = value.length >= maxLinks;

  const addDraft = () => {
    if (isAtLimit) return;
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (!value.includes(trimmed)) {
      onChange([...value, trimmed].slice(0, maxLinks));
    }
    setDraft("");
  };

  const removeAt = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx));
  };

  const ringClass =
    accentColor === "indigo"
      ? "focus:ring-indigo-500"
      : "focus:ring-blue-500";
  const btnClass =
    accentColor === "indigo"
      ? "bg-indigo-600 hover:bg-indigo-700"
      : "bg-blue-600 hover:bg-blue-700";

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-semibold text-slate-700">
          Social Media Post / Reel Links (Optional)
        </label>
        <span className="text-[10px] text-slate-500 font-semibold">
          {value.length}/{maxLinks} links (Max {maxLinks})
        </span>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="url"
          disabled={isAtLimit}
          placeholder={
            isAtLimit
              ? `Maximum ${maxLinks} links reached`
              : "https://www.instagram.com/reel/... or https://youtu.be/..."
          }
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addDraft();
            }
          }}
          onBlur={() => {
            if (!isAtLimit && /^https?:\/\//i.test(draft.trim())) {
              addDraft();
            }
          }}
          className={`flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 disabled:bg-slate-100 disabled:text-slate-400 ${ringClass}`}
        />
        <button
          type="button"
          onClick={addDraft}
          disabled={isAtLimit}
          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0 ${btnClass}`}
        >
          <Plus className="size-3.5" />
          <span>Add Link</span>
        </button>
      </div>
      {isAtLimit && (
        <p className="text-[11px] font-medium text-amber-700">
          Maximum {maxLinks} social media links can be added. Remove one to add another.
        </p>
      )}

      {value.length > 0 && (
        <div className="space-y-1.5">
          {value.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Link2 className="size-3.5 text-slate-500 shrink-0" />
                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 shrink-0">
                  {getSocialPlatformLabel(url)}
                </span>
                <span className="text-slate-700 truncate">{url}</span>
              </div>
              <button
                type="button"
                onClick={() => removeAt(idx)}
                className="p-0.5 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                aria-label="Remove social media link"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
