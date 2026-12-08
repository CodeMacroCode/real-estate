"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Save,
  Building,
  Palette,
  Phone,
  Globe,
  ShieldCheck,
  Layout,
  Upload,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Loader2,
  Search,
  MapPin,
  Image as ImageIcon,
  FileText,
  Home,
  Newspaper,
  Plus,
  Trash2,
  Eye,
  Quote,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import {
  HERO_COVER_RATIO_OPTIONS,
  HERO_WHITE_GLASS_STYLE,
  getHeroCoverImageOpacity,
  getHeroCoverRatioOption,
  isHeroLightGlassMode,
} from "@/lib/websiteHero";

interface WebmasterModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminId: string;
  agencySlug: string;
  initialSettings: any;
  onSaved?: () => void;
}

const MAX_TESTIMONIALS = 10;

const DEFAULT_PRELOADED_TESTIMONIALS = [
  {
    name: "Rajesh Deshmukh",
    designation: "Managing Director",
    company: "Deshmukh Ventures",
    description:
      "From site shortlisting to RERA title verification and final registration, the entire acquisition was transparent and seamless. Our family moved into our dream residence ahead of schedule.",
    details: "4 BHK Sky Residence • Wardha Road • Possession in 21 Days",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    imageUrl: "",
    cardStyle: "video" as const,
  },
  {
    name: "Sneha Kulkarni",
    designation: "Founder",
    company: "Kulkarni Design Studio",
    description:
      "As a first-time commercial buyer, I appreciated how clearly every carpet area figure, payment milestone, and legal document was explained. Truly trustworthy real estate advisory.",
    details: "Commercial Studio Office • Dharampeth • Verified RERA Title",
    videoUrl: "",
    imageUrl: "",
    cardStyle: "dark_quote" as const,
  },
  {
    name: "Vikramaditya Joshi",
    designation: "Co-Founder",
    company: "Inceptify Tech",
    description:
      "Their curated walkthroughs and honest developer comparisons saved us weeks of effort. We secured a high-appreciation corner plot with zero hidden charges.",
    details: "Corner Villa Plot • Besa • 100% Clear Documentation",
    videoUrl: "https://www.instagram.com/reel/C0x00000000/",
    imageUrl: "",
    cardStyle: "split_accent" as const,
  },
];

const MAX_HERO_TEXT_CHARS = 30;

function clampToMaxChars(text: string, maxChars: number): string {
  if (!text) return "";
  return text.length > maxChars ? text.slice(0, maxChars) : text;
}

function withPreloadedTestimonials(settings: any) {
  const base = settings || {};
  const existing = Array.isArray(base.testimonials) ? base.testimonials : [];
  const existingHero = base.hero || {};
  const heroWithDefaults = {
    ...existingHero,
    eyebrowText: existingHero.eyebrowText?.trim()
      ? existingHero.eyebrowText
      : "Your Search For Home",
    headline: existingHero.headline?.trim()
      ? existingHero.headline
      : "Your Search For Home Ends Here",
  };
  if (existing.length > 0) {
    return {
      ...base,
      hero: heroWithDefaults,
    };
  }
  return {
    ...base,
    hero: heroWithDefaults,
    testimonials: DEFAULT_PRELOADED_TESTIMONIALS.map((item) => ({ ...item })),
  };
}

export function WebmasterModal({
  isOpen,
  onClose,
  adminId,
  agencySlug,
  initialSettings,
  onSaved,
}: WebmasterModalProps) {
  const [activeTab, setActiveTab] = useState<
    | "templates"
    | "navbar"
    | "branding"
    | "hero"
    | "about"
    | "testimonials"
    | "theme"
    | "contact"
    | "social"
    | "regulatory"
    | "footer"
    | "news"
    | "seo"
  >("templates");

  const [formData, setFormData] = useState<any>(() =>
    withPreloadedTestimonials(initialSettings),
  );
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingFooterLogo, setUploadingFooterLogo] = useState(false);
  const [uploadingAboutBanner, setUploadingAboutBanner] = useState(false);
  const [uploadingOgImage, setUploadingOgImage] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);
  const [uploadingTestimonialIdx, setUploadingTestimonialIdx] = useState<number | null>(null);
  const [geocoding, setGeocoding] = useState(false);
  const [geoResults, setGeoResults] = useState<any[]>([]);
  const [geoError, setGeoError] = useState("");
  const [previewTemplateModal, setPreviewTemplateModal] = useState<
    "template1" | "default" | null
  >(null);

  const MAPTILER_KEY = "CWVeoDxzhkO07kO693u0";

  const handleSearchLocation = async () => {
    const query = formData.contact?.address;
    if (!query || !query.trim()) {
      setGeoError("Please enter an office address or locality first to search.");
      return;
    }

    setGeocoding(true);
    setGeoError("");
    setGeoResults([]);

    try {
      const res = await fetch(
        `https://api.maptiler.com/geocoding/${encodeURIComponent(query.trim())}.json?key=${MAPTILER_KEY}&limit=5`
      );
      const json = await res.json();
      if (!res.ok || !json.features || json.features.length === 0) {
        setGeoError("No exact match found for this query. Try adding city/state.");
        return;
      }

      setGeoResults(json.features);
    } catch (err: any) {
      setGeoError("Failed to connect to location search service.");
    } finally {
      setGeocoding(false);
    }
  };

  const handleSelectLocation = (feature: any) => {
    const [lng, lat] = feature.center || [undefined, undefined];
    if (lat !== undefined && lng !== undefined) {
      setFormData((prev: any) => ({
        ...prev,
        contact: {
          ...(prev.contact || {}),
          latitude: parseFloat(lat.toFixed(6)),
          longitude: parseFloat(lng.toFixed(6)),
          city:
            feature.context?.find((c: any) => c.id?.startsWith("place"))?.text ||
            prev.contact?.city ||
            "",
        },
      }));
    }
    setGeoResults([]);
  };

  // Sync formData whenever initialSettings changes or modal opens
  useEffect(() => {
    setFormData(withPreloadedTestimonials(initialSettings));
  }, [initialSettings]);

  if (!isOpen) return null;

  const handleChange = (section: string, key: string, value: any) => {
    setFormData((prev: any) => ({
      ...prev,
      [section]: {
        ...(prev[section] || {}),
        [key]: value,
      },
    }));
  };

  const handleSeoPageChange = (key: string, value: string) => {
    setFormData((prev: any) => ({
      ...prev,
      seo: {
        ...(prev.seo || {}),
        pages: {
          ...(prev.seo?.pages || {}),
          [key]: value,
        },
      },
    }));
  };

  const adjustBrightness = (hex: string, percent: number) => {
    try {
      const num = parseInt(hex.replace("#", ""), 16);
      const r = Math.max(0, Math.min(255, ((num >> 16) + Math.round(255 * (percent / 100)))));
      const g = Math.max(0, Math.min(255, (((num >> 8) & 0x00ff) + Math.round(255 * (percent / 100)))));
      const b = Math.max(0, Math.min(255, ((num & 0x0000ff) + Math.round(255 * (percent / 100)))));
      return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
    } catch {
      return hex;
    }
  };

  const handlePrimaryColorChange = (newPrimary: string) => {
    // Automatically derive a complementary deepColor so footers, blueprint headers, and darker cards match flawlessly
    const derivedDeep = adjustBrightness(newPrimary, -25);
    setFormData((prev: any) => ({
      ...prev,
      theme: {
        ...(prev.theme || {}),
        primaryColor: newPrimary,
        deepColor: derivedDeep,
      },
    }));
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "logo" | "footerLogo" | "cover" | "aboutBanner" | "ogImage" | "favicon",
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg("");
    if (type === "logo") setUploadingLogo(true);
    if (type === "cover") setUploadingCover(true);
    if (type === "footerLogo") setUploadingFooterLogo(true);
    if (type === "aboutBanner") setUploadingAboutBanner(true);
    if (type === "ogImage") setUploadingOgImage(true);
    if (type === "favicon") setUploadingFavicon(true);

    try {
      const data = new FormData();
      data.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: data,
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to upload image file to server");
      }

      const fileUrl = json.data?.fileUrl || json.fileUrl;
      if (!fileUrl) {
        throw new Error("Server did not return a valid file URL");
      }

      if (type === "logo") {
        handleChange("branding", "logoUrl", fileUrl);
      } else if (type === "footerLogo") {
        handleChange("footer", "logoUrl", fileUrl);
      } else if (type === "cover") {
        handleChange("hero", "coverImageUrl", fileUrl);
      } else if (type === "aboutBanner") {
        handleChange("aboutUs", "bannerImageUrl", fileUrl);
      } else if (type === "ogImage") {
        handleChange("seo", "ogImageUrl", fileUrl);
      } else if (type === "favicon") {
        handleChange("seo", "faviconUrl", fileUrl);
      }
      toast.success("Image uploaded successfully");
    } catch (err: any) {
      const msg = err.message || "Failed to upload file";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      e.target.value = "";
      if (type === "logo") setUploadingLogo(false);
      if (type === "cover") setUploadingCover(false);
      if (type === "footerLogo") setUploadingFooterLogo(false);
      if (type === "aboutBanner") setUploadingAboutBanner(false);
      if (type === "ogImage") setUploadingOgImage(false);
      if (type === "favicon") setUploadingFavicon(false);
    }
  };

  const handleTestimonialImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    idx: number,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg("");
    setUploadingTestimonialIdx(idx);
    try {
      const data = new FormData();
      data.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: data,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to upload image file to server");
      }
      const fileUrl = json.data?.fileUrl || json.fileUrl;
      if (!fileUrl) {
        throw new Error("Server did not return a valid file URL");
      }

      setFormData((prev: any) => {
        const next = [...(Array.isArray(prev.testimonials) ? prev.testimonials : [])];
        next[idx] = { ...(next[idx] || {}), imageUrl: fileUrl };
        return { ...prev, testimonials: next };
      });
      toast.success("Testimonial photo uploaded");
    } catch (err: any) {
      const msg = err.message || "Failed to upload testimonial photo";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      e.target.value = "";
      setUploadingTestimonialIdx(null);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setErrorMsg("");
    setSaveSuccess(false);

    try {
      const res = await fetch(`/api/website-management/settings?adminId=${adminId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(formData),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to update website settings");
      }

      setSaveSuccess(true);
      toast.success("Website customization saved!");
      if (onSaved) onSaved();

      // Automatically close the modal after brief confirmation
      setTimeout(() => {
        onClose();
      }, 700);
    } catch (err: any) {
      const msg = err.message || "An unexpected error occurred";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const themePresets = [
    {
      name: "Classic Emerald & Brass",
      primary: "#0e3b2e",
      deep: "#0b2d22",
      accent: "#b5822c",
      paper: "#f6f2ea",
    },
    {
      name: "Royal Navy & Gold",
      primary: "#0f233a",
      deep: "#0a1726",
      accent: "#c59b27",
      paper: "#f5f6f8",
    },
    {
      name: "Slate & Terracotta",
      primary: "#1f2421",
      deep: "#141715",
      accent: "#c85a32",
      paper: "#f7f5f2",
    },
    {
      name: "Rich Burgundy & Gold",
      primary: "#3b111a",
      deep: "#260b11",
      accent: "#d4a359",
      paper: "#fcf8f6",
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                Webmaster Customizer
              </span>
              <span className="text-xs text-slate-500 font-mono">
                /portal-properties?agency={agencySlug}
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 mt-1">
              Customize Agency Public Website
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={`/portal-properties?agency=${agencySlug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900 bg-blue-50 border border-blue-200 rounded-lg shadow-2xs hover:bg-blue-100 transition"
              title="Open Website Home Section"
            >
              <Home className="size-3.5" />
              <span>Home Section</span>
              <ExternalLink className="size-3" />
            </a>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>

        {/* Tab Row (wraps cleanly without horizontal scrollbar clipping) */}
        <div className="flex flex-wrap items-center gap-1.5 px-6 py-2.5 border-b border-slate-200 bg-white shrink-0 text-xs font-medium">
          {[
            { id: "templates", label: "Template Design", Icon: Layout },
            { id: "navbar", label: "Navbar Control", Icon: SlidersHorizontal },
            { id: "branding", label: "Logo & Brand", Icon: Building },
            { id: "hero", label: "Hero & Banners", Icon: Layout },
            { id: "about", label: "About Us", Icon: FileText },
            { id: "testimonials", label: "Testimonials", Icon: Quote },
            { id: "theme", label: "Theme Colors", Icon: Palette },
            { id: "contact", label: "Contact & Map", Icon: Phone },
            { id: "social", label: "Social Platforms", Icon: Globe },
            { id: "regulatory", label: "RERA Badge", Icon: ShieldCheck },
            { id: "footer", label: "Footer Section", Icon: Layout },
            { id: "news", label: "News (60s)", Icon: Newspaper },
            { id: "seo", label: "SEO & Metadata", Icon: Search },
          ].map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id as typeof activeTab)}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer border ${
                  isActive
                    ? "bg-blue-50 text-blue-700 border-blue-200 font-bold"
                    : "bg-white text-slate-600 border-transparent hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon className="size-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="p-6 overflow-y-auto flex-1 min-h-0 space-y-6">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {saveSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-xs flex items-center gap-2">
              <CheckCircle2 className="size-4 shrink-0" />
              <span>Settings saved successfully! Refreshing live portal...</span>
            </div>
          )}

          {/* Navbar Control Tab */}
          {activeTab === "navbar" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Website Navbar Section Control
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Check only the navigation sections you want visible on your client-side website header.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev: any) => ({
                        ...prev,
                        navbarVisibility: {
                          home: true,
                          buy: true,
                          rent: true,
                          properties: true,
                          projects: true,
                          about: true,
                          testimonials: true,
                          contact: true,
                        },
                      }))
                    }
                    className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg transition cursor-pointer"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev: any) => ({
                        ...prev,
                        navbarVisibility: {
                          home: true,
                          buy: false,
                          rent: false,
                          properties: false,
                          projects: false,
                          about: false,
                          testimonials: false,
                          contact: false,
                        },
                      }))
                    }
                    className="px-3 py-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition cursor-pointer"
                  >
                    Only Home
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    key: "home",
                    label: "Home",
                    desc: "Main agency portal landing page",
                  },
                  {
                    key: "buy",
                    label: "Buy (Dropdown)",
                    desc: "For Sale, New Projects & Commercial Buy links",
                  },
                  {
                    key: "rent",
                    label: "Rent (Dropdown)",
                    desc: "Rental Homes, Villas & Commercial Lease links",
                  },
                  {
                    key: "properties",
                    label: "Properties",
                    desc: "Full curated property listings directory",
                  },
                  {
                    key: "projects",
                    label: "Projects",
                    desc: "New launches & township developments",
                  },
                  {
                    key: "about",
                    label: "About Us",
                    desc: "Agency story, mission, vision & credentials",
                  },
                  {
                    key: "testimonials",
                    label: "Testimonials",
                    desc: "Client reviews, YouTube & Instagram success stories",
                  },
                  {
                    key: "contact",
                    label: "Contact",
                    desc: "Office details, inquiry form & contact page",
                  },
                ].map((item) => {
                  const navState = formData.navbarVisibility || {};
                  const checked = navState[item.key] !== false;
                  return (
                    <label
                      key={item.key}
                      className={`flex items-start gap-3 p-3.5 rounded-xl border transition cursor-pointer ${
                        checked
                          ? "border-blue-300 bg-blue-50/50"
                          : "border-slate-200 bg-slate-50/60 opacity-75 hover:opacity-100"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const isChecked = e.target.checked;
                          setFormData((prev: any) => ({
                            ...prev,
                            navbarVisibility: {
                              home: true,
                              buy: true,
                              rent: true,
                              properties: true,
                              projects: true,
                              about: true,
                              testimonials: true,
                              contact: true,
                              ...(prev.navbarVisibility || {}),
                              [item.key]: isChecked,
                            },
                          }));
                        }}
                        className="mt-0.5 size-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {item.desc}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>

              {/* Live Navbar Preview Strip */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Live Navbar Preview
                </div>
                <div className="bg-white border border-slate-200 rounded-lg px-4 py-2.5 flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-800">
                  {[
                    { key: "home", label: "Home" },
                    { key: "buy", label: "Buy ▾" },
                    { key: "rent", label: "Rent ▾" },
                    { key: "properties", label: "Properties" },
                    { key: "projects", label: "Projects" },
                    { key: "about", label: "About Us" },
                    { key: "testimonials", label: "Testimonials" },
                    { key: "contact", label: "Contact" },
                  ]
                    .filter((n) => (formData.navbarVisibility || {})[n.key] !== false)
                    .map((n) => (
                      <span
                        key={n.key}
                        className="px-2 py-0.5 rounded bg-slate-100 text-slate-800"
                      >
                        {n.label}
                      </span>
                    ))}
                  {[
                    "home",
                    "buy",
                    "rent",
                    "properties",
                    "projects",
                    "about",
                    "testimonials",
                    "contact",
                  ].every((k) => (formData.navbarVisibility || {})[k] === false) && (
                    <span className="text-slate-400 italic">
                      No navbar links selected
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 1. Branding Tab */}
          {activeTab === "branding" && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Company Identity</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Company / Agency Name
                  </label>
                  <input
                    type="text"
                    value={formData.branding?.companyName || ""}
                    onChange={(e) => handleChange("branding", "companyName", e.target.value)}
                    placeholder="e.g. Prasad Realty"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tagline / Subtext
                  </label>
                  <input
                    type="text"
                    value={formData.branding?.tagline || ""}
                    onChange={(e) => handleChange("branding", "tagline", e.target.value)}
                    placeholder="e.g. Property Portal • RERA Approved"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Company Logo (Server Upload)
                </label>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer shadow-2xs transition">
                    <Upload className="size-4 text-blue-600" />
                    <span>{uploadingLogo ? "Uploading file..." : "Upload Logo Image"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      disabled={uploadingLogo}
                      onChange={(e) => handleFileUpload(e, "logo")}
                      className="hidden"
                    />
                  </label>

                  {formData.branding?.logoUrl ? (
                    <div className="flex items-center gap-2">
                      <div className="h-10 px-2 border border-slate-200 rounded flex items-center justify-center bg-slate-50">
                        <img
                          src={formData.branding.logoUrl}
                          alt="Logo Preview"
                          className="max-h-8 max-w-[120px] object-contain"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleChange("branding", "logoUrl", "")}
                        className="text-xs text-rose-600 hover:underline font-semibold"
                      >
                        Remove Logo
                      </button>
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-500">
                      No custom logo uploaded. System will use monogram icon.
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Supported formats: PNG, JPG, WEBP, SVG. Files are stored on server and served via persistent URL.
                </p>
              </div>
            </div>
          )}

          {/* 2. Hero & Banner Tab */}
          {activeTab === "hero" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">Hero Section Banners &amp; Titles</h3>
                <a
                  href={`/portal-properties?agency=${agencySlug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition shrink-0"
                >
                  <Home className="size-3.5" />
                  <span>Preview Home Section</span>
                  <ExternalLink className="size-3.5" />
                </a>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Eyebrow Text (Small Uppercase Label)
                  </label>
                  <span
                    className={`text-[10px] font-bold ${
                      (formData.hero?.eyebrowText || "").length >= MAX_HERO_TEXT_CHARS
                        ? "text-amber-600"
                        : "text-slate-500"
                    }`}
                  >
                    {(formData.hero?.eyebrowText || "").length} / {MAX_HERO_TEXT_CHARS} chars
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={MAX_HERO_TEXT_CHARS}
                  value={clampToMaxChars(formData.hero?.eyebrowText || "", MAX_HERO_TEXT_CHARS)}
                  onChange={(e) =>
                    handleChange(
                      "hero",
                      "eyebrowText",
                      clampToMaxChars(e.target.value, MAX_HERO_TEXT_CHARS),
                    )
                  }
                  placeholder="Your Search For Home"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Hero Big Headline
                  </label>
                  <span
                    className={`text-[10px] font-bold ${
                      (formData.hero?.headline || "").length >= MAX_HERO_TEXT_CHARS
                        ? "text-amber-600"
                        : "text-slate-500"
                    }`}
                  >
                    {(formData.hero?.headline || "").length} / {MAX_HERO_TEXT_CHARS} chars
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={MAX_HERO_TEXT_CHARS}
                  value={clampToMaxChars(formData.hero?.headline || "", MAX_HERO_TEXT_CHARS)}
                  onChange={(e) =>
                    handleChange(
                      "hero",
                      "headline",
                      clampToMaxChars(e.target.value, MAX_HERO_TEXT_CHARS),
                    )
                  }
                  placeholder="Your Search For Home Ends Here"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Hero Description / Subheading
                  </label>
                  <span
                    className={`text-[10px] font-bold ${
                      (formData.hero?.subheadline || "").length >= MAX_HERO_TEXT_CHARS
                        ? "text-amber-600"
                        : "text-slate-500"
                    }`}
                  >
                    {(formData.hero?.subheadline || "").length} / {MAX_HERO_TEXT_CHARS} chars (Center Aligned)
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={MAX_HERO_TEXT_CHARS}
                  value={clampToMaxChars(formData.hero?.subheadline || "", MAX_HERO_TEXT_CHARS)}
                  onChange={(e) =>
                    handleChange(
                      "hero",
                      "subheadline",
                      clampToMaxChars(e.target.value, MAX_HERO_TEXT_CHARS),
                    )
                  }
                  placeholder="Direct buyer exchange..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-900">
                      Hero Background Cover Banner (Full-Width Green Plate)
                    </label>
                    <p className="text-[11px] text-slate-500">
                      Replaces the solid green hero background behind your headline with a custom cover image &amp; chosen aspect ratio.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer shadow-2xs transition">
                      <Upload className="size-4 text-blue-600" />
                      <span>
                        {uploadingCover
                          ? "Uploading cover..."
                          : formData.hero?.coverImageUrl
                            ? "Change Cover Banner"
                            : "Upload Cover Banner"}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        disabled={uploadingCover}
                        onChange={(e) => handleFileUpload(e, "cover")}
                        className="hidden"
                      />
                    </label>

                    {formData.hero?.coverImageUrl && (
                      <button
                        type="button"
                        onClick={() => handleChange("hero", "coverImageUrl", "")}
                        className="px-2.5 py-2 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition"
                      >
                        Remove Cover
                      </button>
                    )}
                  </div>
                </div>

                {/* Cover Banner Aspect Ratio Selector */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {HERO_COVER_RATIO_OPTIONS.map((opt) => {
                    const selected =
                      (formData.hero?.coverAspectRatio || "auto") === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          handleChange("hero", "coverAspectRatio", opt.value)
                        }
                        className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                          selected
                            ? "border-blue-600 bg-blue-50 text-blue-900 ring-1 ring-blue-600/20"
                            : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        <div className="text-xs font-bold">{opt.shortLabel}</div>
                        <div className="text-[10px] text-slate-500 truncate mt-0.5">
                          {opt.hint}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Image Opacity Control */}
                {formData.hero?.coverImageUrl && (
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label className="font-semibold text-slate-700">
                        Image Opacity (Transparency)
                      </label>
                      <span className="text-blue-700 font-bold">
                        {typeof formData.hero?.coverImageOpacity === "number"
                          ? formData.hero.coverImageOpacity
                          : 100}
                        %
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={
                        typeof formData.hero?.coverImageOpacity === "number"
                          ? formData.hero.coverImageOpacity
                          : 100
                      }
                      onChange={(e) =>
                        handleChange(
                          "hero",
                          "coverImageOpacity",
                          Number(e.target.value),
                        )
                      }
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>0% Transparent</span>
                      <span>100% Solid</span>
                    </div>
                  </div>
                )}

                {/* Live Ratio Preview Box */}
                {(() => {
                  const activeRatio = getHeroCoverRatioOption(
                    formData.hero?.coverAspectRatio,
                  );
                  const hasCover = Boolean(formData.hero?.coverImageUrl);
                  const imageOpacity = getHeroCoverImageOpacity(
                    formData.hero?.coverImageOpacity,
                  );
                  const lightGlass = hasCover && isHeroLightGlassMode(imageOpacity);
                  const plateColor = formData.theme?.primaryColor || "#0e3b2e";
                  return (
                    <div
                      className={`relative w-full overflow-hidden rounded-xl border-2 ${activeRatio.previewAspectClass} flex items-center px-5 py-4 transition-all`}
                      style={{
                        ...(hasCover
                          ? HERO_WHITE_GLASS_STYLE
                          : { backgroundColor: plateColor }),
                        borderColor: formData.theme?.accentColor || "#b5822c",
                      }}
                    >
                      {hasCover ? (
                        <img
                          src={formData.hero.coverImageUrl}
                          alt="Hero Cover Preview"
                          className="absolute inset-0 w-full h-full object-cover object-center transition-opacity"
                          style={{ opacity: imageOpacity }}
                        />
                      ) : (
                        <div className="absolute right-4 top-3 flex items-center gap-1.5 text-[10px] font-semibold text-white/75 bg-black/20 px-2.5 py-1 rounded-full">
                          <ImageIcon className="size-3" />
                          <span>Solid Theme Plate ({activeRatio.label})</span>
                        </div>
                      )}

                      <div
                        className={`relative z-10 max-w-md space-y-1 ${
                          lightGlass
                            ? "text-slate-900"
                            : "text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.4)]"
                        }`}
                      >
                        {formData.hero?.eyebrowText?.trim() && (
                          <div
                            className="text-[9px] font-bold uppercase tracking-widest"
                            style={{
                              color: lightGlass
                                ? "#9a6b1f"
                                : formData.theme?.accentColor || "#b5822c",
                            }}
                          >
                            {formData.hero.eyebrowText.trim()}
                          </div>
                        )}
                        {formData.hero?.headline?.trim() && (
                          <div className="text-sm sm:text-base font-bold leading-snug line-clamp-2">
                            {formData.hero.headline.trim()}
                          </div>
                        )}
                        <div
                          className={`text-[10px] ${
                            lightGlass ? "text-slate-600" : "text-white/80"
                          }`}
                        >
                          Ratio: {activeRatio.label}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {/* About Us Tab */}
          {activeTab === "about" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    About Us Page Customizer
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Configure your public About Us page story, mission, vision, stats, and agency pillars.
                  </p>
                </div>
                <a
                  href={`/portal-about?agency=${agencySlug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition shrink-0"
                >
                  <span>Preview About Page</span>
                  <ExternalLink className="size-3.5" />
                </a>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Page Eyebrow Label
                  </label>
                  <input
                    type="text"
                    value={formData.aboutUs?.eyebrowText || ""}
                    onChange={(e) => handleChange("aboutUs", "eyebrowText", e.target.value)}
                    placeholder="e.g. ABOUT OUR AGENCY • VERIFIED ADVISORY"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    About Page Headline
                  </label>
                  <input
                    type="text"
                    value={formData.aboutUs?.headline || ""}
                    onChange={(e) => handleChange("aboutUs", "headline", e.target.value)}
                    placeholder="e.g. Trusted Real Estate Guidance Built on Legal Clarity."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  About Us Image / Office Photo (Optional)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer shadow-2xs transition">
                    <Upload className="size-4 text-blue-600" />
                    <span>{uploadingAboutBanner ? "Uploading photo..." : "Upload About Photo"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={uploadingAboutBanner}
                      onChange={(e) => handleFileUpload(e, "aboutBanner")}
                      className="hidden"
                    />
                  </label>

                  {formData.aboutUs?.bannerImageUrl && (
                    <div className="flex items-center gap-2">
                      <div className="h-10 w-16 rounded border border-slate-200 overflow-hidden bg-slate-50">
                        <img
                          src={formData.aboutUs.bannerImageUrl}
                          alt="About Photo Preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleChange("aboutUs", "bannerImageUrl", "")}
                        className="text-xs font-semibold text-rose-600 hover:underline"
                      >
                        Remove Photo
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Agency Story &amp; Overview
                </label>
                <textarea
                  rows={4}
                  value={formData.aboutUs?.story || ""}
                  onChange={(e) => handleChange("aboutUs", "story", e.target.value)}
                  placeholder="Write about your agency heritage, values, RERA commitment, and expertise..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Years Experience
                  </label>
                  <input
                    type="text"
                    value={formData.aboutUs?.yearsExperience || ""}
                    onChange={(e) => handleChange("aboutUs", "yearsExperience", e.target.value)}
                    placeholder="10+"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Properties Delivered
                  </label>
                  <input
                    type="text"
                    value={formData.aboutUs?.propertiesSoldCount || ""}
                    onChange={(e) => handleChange("aboutUs", "propertiesSoldCount", e.target.value)}
                    placeholder="500+"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Happy Clients
                  </label>
                  <input
                    type="text"
                    value={formData.aboutUs?.happyClientsCount || ""}
                    onChange={(e) => handleChange("aboutUs", "happyClientsCount", e.target.value)}
                    placeholder="1,200+"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Specialist Advisors
                  </label>
                  <input
                    type="text"
                    value={formData.aboutUs?.teamSizeCount || ""}
                    onChange={(e) => handleChange("aboutUs", "teamSizeCount", e.target.value)}
                    placeholder="25+"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <label className="block text-xs font-bold text-slate-800">
                    Mission Card
                  </label>
                  <input
                    type="text"
                    value={formData.aboutUs?.missionTitle || ""}
                    onChange={(e) => handleChange("aboutUs", "missionTitle", e.target.value)}
                    placeholder="Our Mission"
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                  <textarea
                    rows={2}
                    value={formData.aboutUs?.missionDescription || ""}
                    onChange={(e) => handleChange("aboutUs", "missionDescription", e.target.value)}
                    placeholder="Deliver transparent, verified property transactions..."
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div className="space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <label className="block text-xs font-bold text-slate-800">
                    Vision Card
                  </label>
                  <input
                    type="text"
                    value={formData.aboutUs?.visionTitle || ""}
                    onChange={(e) => handleChange("aboutUs", "visionTitle", e.target.value)}
                    placeholder="Our Vision"
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                  <textarea
                    rows={2}
                    value={formData.aboutUs?.visionDescription || ""}
                    onChange={(e) => handleChange("aboutUs", "visionDescription", e.target.value)}
                    placeholder="Become the region's most trusted real estate advisory..."
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="block text-xs font-bold text-slate-800">
                  Core Highlights / Why Choose Us (3 Pillars)
                </label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[0, 1, 2].map((idx) => {
                    const currentHighlights = Array.isArray(formData.aboutUs?.highlights)
                      ? formData.aboutUs.highlights
                      : [];
                    const item = currentHighlights[idx] || { title: "", description: "" };
                    const updateHighlight = (field: "title" | "description", val: string) => {
                      const next = [0, 1, 2].map((i) => ({
                        title: currentHighlights[i]?.title || "",
                        description: currentHighlights[i]?.description || "",
                      }));
                      next[idx][field] = val;
                      handleChange("aboutUs", "highlights", next);
                    };
                    return (
                      <div
                        key={idx}
                        className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5"
                      >
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => updateHighlight("title", e.target.value)}
                          placeholder={`Pillar ${idx + 1} Title`}
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-semibold"
                        />
                        <textarea
                          rows={2}
                          value={item.description}
                          onChange={(e) => updateHighlight("description", e.target.value)}
                          placeholder={`Pillar ${idx + 1} short description...`}
                          className="w-full px-2.5 py-1.5 text-[11px] border border-slate-300 rounded-lg bg-white"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 3. Theme Colors Tab */}
          {activeTab === "theme" && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Website Theme Palette</h3>
              <p className="text-xs text-slate-500">
                Choose a pre-matched editorial palette or customize primary and accent colors directly.
              </p>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {themePresets.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      setFormData((prev: any) => ({
                        ...prev,
                        theme: {
                          primaryColor: preset.primary,
                          deepColor: preset.deep,
                          accentColor: preset.accent,
                          paperColor: preset.paper,
                        },
                      }));
                    }}
                    className={`p-3 text-left border rounded-xl hover:shadow-xs transition ${
                      formData.theme?.primaryColor === preset.primary
                        ? "border-blue-600 ring-2 ring-blue-500/20"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-2">
                      <div
                        className="size-5 rounded border"
                        style={{ backgroundColor: preset.primary }}
                      />
                      <div
                        className="size-5 rounded border"
                        style={{ backgroundColor: preset.accent }}
                      />
                      <div
                        className="size-5 rounded border"
                        style={{ backgroundColor: preset.paper }}
                      />
                    </div>
                    <div className="text-xs font-bold text-slate-800">{preset.name}</div>
                  </button>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Primary Brand Color (Hero, Titles, Border)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.theme?.primaryColor || "#0e3b2e"}
                      onChange={(e) => handlePrimaryColorChange(e.target.value)}
                      className="size-9 rounded border border-slate-300 p-0.5 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={formData.theme?.primaryColor || "#0e3b2e"}
                      onChange={(e) => handlePrimaryColorChange(e.target.value)}
                      className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Accent Color (Buttons, Badges, Labels)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.theme?.accentColor || "#b5822c"}
                      onChange={(e) => handleChange("theme", "accentColor", e.target.value)}
                      className="size-9 rounded border border-slate-300 p-0.5 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={formData.theme?.accentColor || "#b5822c"}
                      onChange={(e) => handleChange("theme", "accentColor", e.target.value)}
                      className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Background Color (Page Paper Canvas)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.theme?.paperColor || "#f6f2ea"}
                      onChange={(e) => handleChange("theme", "paperColor", e.target.value)}
                      className="size-9 rounded border border-slate-300 p-0.5 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={formData.theme?.paperColor || "#f6f2ea"}
                      onChange={(e) => handleChange("theme", "paperColor", e.target.value)}
                      className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Live Mini Preview Demo */}
              <div className="mt-4 pt-3 border-t border-slate-100">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                  Live Site Demo Preview (Auto-Updates with Color Picker)
                </div>
                <div
                  className="rounded-xl border border-slate-200 overflow-hidden shadow-sm"
                  style={{ backgroundColor: formData.theme?.paperColor || "#f6f2ea" }}
                >
                  {/* Demo Header */}
                  <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className="size-6 flex items-center justify-center font-bold text-white text-[10px]"
                        style={{ backgroundColor: formData.theme?.primaryColor || "#0e3b2e" }}
                      >
                        {(formData.branding?.companyName || agencySlug || "A")
                          .trim()
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                      <span
                        className="font-serif font-bold text-xs"
                        style={{ color: formData.theme?.primaryColor || "#0e3b2e" }}
                      >
                        {formData.branding?.companyName?.trim() || agencySlug}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600">
                      <span>Buy</span>
                      <span>Rent</span>
                      <span>Projects</span>
                     
                    </div>
                  </div>

                  {/* Demo Hero & Banner Frame */}
                  <div
                    className="p-5 text-white flex flex-col md:flex-row items-center justify-between gap-4 border-b-2"
                    style={{
                      backgroundColor: formData.theme?.primaryColor || "#0e3b2e",
                      borderColor: formData.theme?.accentColor || "#b5822c",
                    }}
                  >
                    <div className="space-y-1.5 max-w-md min-h-[2.5rem]">
                      {formData.hero?.eyebrowText?.trim() && (
                        <span
                          className="text-[10px] font-bold uppercase tracking-wider block"
                          style={{ color: formData.theme?.accentColor || "#b5822c" }}
                        >
                          {formData.hero.eyebrowText.trim()}
                        </span>
                      )}
                      {formData.hero?.headline?.trim() && (
                        <h4 className="font-serif text-base font-bold leading-tight">
                          {formData.hero.headline.trim()}
                        </h4>
                      )}
                      {formData.hero?.subheadline?.trim() && (
                        <p className="text-[11px] opacity-80 line-clamp-2">
                          {formData.hero.subheadline.trim()}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      {/* Mini Banner Frame Preview */}
                      <div
                        className="w-24 h-14 border-2 p-1 rounded flex items-center justify-center text-[9px] font-bold text-center"
                        style={{
                          backgroundColor:
                            formData.theme?.deepColor ||
                            adjustBrightness(formData.theme?.primaryColor || "#0e3b2e", -25),
                          borderColor: formData.theme?.accentColor || "#b5822c",
                          color: formData.theme?.accentColor || "#b5822c",
                        }}
                      >
                        Banner Frame
                      </div>
                      <button
                        type="button"
                        className="px-3.5 py-1.5 text-xs font-bold text-slate-900 shadow-sm"
                        style={{ backgroundColor: formData.theme?.accentColor || "#b5822c" }}
                      >
                        Search
                      </button>
                    </div>
                  </div>

                  {/* Demo 03 — Architectural Blueprint Header Preview */}
                  <div className="p-4 space-y-3">
                    <div
                      className="p-3 text-white flex items-center justify-between border-b"
                      style={{
                        backgroundColor:
                          formData.theme?.deepColor ||
                          adjustBrightness(formData.theme?.primaryColor || "#0e3b2e", -25),
                        borderColor: formData.theme?.primaryColor || "#0e3b2e",
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className="size-6 border flex items-center justify-center text-[10px] font-bold"
                          style={{
                            backgroundColor: formData.theme?.primaryColor || "#0e3b2e",
                            borderColor: formData.theme?.accentColor || "#b5822c",
                            color: formData.theme?.accentColor || "#b5822c",
                          }}
                        >
                          03
                        </div>
                        <div>
                          <div
                            className="text-[9px] font-bold uppercase tracking-wider"
                            style={{ color: formData.theme?.accentColor || "#b5822c" }}
                          >
                            Architectural Blueprint
                          </div>
                          <div className="text-xs font-serif font-bold">
                            Interactive Floor Blueprint &amp; Inspection
                          </div>
                        </div>
                      </div>
                      <span
                        className="text-[10px] px-2 py-0.5 font-bold uppercase"
                        style={{
                          backgroundColor: formData.theme?.accentColor || "#b5822c",
                          color: "#1d2a24",
                        }}
                      >
                        Verified
                      </span>
                    </div>

                    {/* Demo Card on Paper Background */}
                    <div className="flex items-center gap-3">
                      <div className="bg-white border p-3 rounded shadow-xs flex-1 border-slate-200">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span
                            className="font-bold text-sm"
                            style={{ color: formData.theme?.primaryColor || "#0e3b2e" }}
                          >
                            ₹ 75.00 L
                          </span>
                          <span
                            className="text-[10px] font-bold px-1.5 py-0.5 border"
                            style={{
                              borderColor: formData.theme?.accentColor || "#b5822c",
                              color: formData.theme?.accentColor || "#b5822c",
                            }}
                          >
                            Verified
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-700 font-semibold">
                          Luxury 3 BHK Sanctioned Residence
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Wardha Road &bull; 1,450 Sq. Ft.
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Demo Footer Section Preview */}
                  <div
                    className="p-4 text-xs border-t-2"
                    style={{
                      backgroundColor:
                        formData.theme?.deepColor ||
                        adjustBrightness(formData.theme?.primaryColor || "#0e3b2e", -25),
                      borderColor: formData.theme?.primaryColor || "#0e3b2e",
                      color: formData.theme?.paperColor || "#f6f2ea",
                    }}
                  >
                    <div className="flex items-center justify-between text-[11px] mb-2 pb-2 border-b border-white/10">
                      <span className="font-serif font-bold">
                        {formData.branding?.companyName?.trim() || agencySlug}
                      </span>
                      {formData.regulatory?.badgeText?.trim() && (
                        <span
                          className="text-[10px] font-bold tracking-widest uppercase"
                          style={{ color: formData.theme?.accentColor || "#b5822c" }}
                        >
                          {formData.regulatory.badgeText.trim()}
                        </span>
                      )}
                    </div>
                    {(formData.footer?.copyrightText?.trim() ||
                      formData.regulatory?.registrationNumber?.trim()) && (
                      <div className="text-[10px] opacity-70 flex justify-between">
                        <span>{formData.footer?.copyrightText?.trim() || ""}</span>
                        {formData.regulatory?.registrationNumber?.trim() && (
                          <span style={{ color: formData.theme?.accentColor || "#b5822c" }}>
                            {formData.regulatory.registrationNumber.trim()}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. Contact & Map Tab */}
          {activeTab === "contact" && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Office Contact &amp; Google Map</h3>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Office Physical Address
                  </label>
                  <button
                    type="button"
                    onClick={handleSearchLocation}
                    disabled={geocoding}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition"
                    title="Find exact GPS Coordinates (Lat & Long) using MapTiler search"
                  >
                    {geocoding ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Search className="size-3.5" />
                    )}
                    <span>{geocoding ? "Locating..." : "Auto-Locate Coordinates"}</span>
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={formData.contact?.address || ""}
                  onChange={(e) => handleChange("contact", "address", e.target.value)}
                  placeholder="e.g. Block no 3, Plot no 14,24 Mannoday, prince society, Wathoda Rd, Nagpur"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />

                {geoError && (
                  <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1 font-medium">
                    <AlertCircle className="size-3.5" />
                    {geoError}
                  </p>
                )}

                {geoResults.length > 0 && (
                  <div className="mt-2 p-2 bg-blue-50/60 border border-blue-200 rounded-lg space-y-1">
                    <span className="text-[10px] uppercase font-bold text-blue-900 tracking-wider block">
                      Select matching location to set pin coordinates:
                    </span>
                    {geoResults.map((feat: any, idx: number) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectLocation(feat)}
                        className="w-full text-left p-2 rounded bg-white hover:bg-blue-100/70 border border-slate-200 text-xs text-slate-800 flex items-start gap-2 transition"
                      >
                        <MapPin className="size-3.5 text-blue-600 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-semibold">{feat.place_name}</div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            Lat: {feat.center[1]?.toFixed(4)}, Long: {feat.center[0]?.toFixed(4)}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={formData.contact?.city || ""}
                    onChange={(e) => handleChange("contact", "city", e.target.value)}
                    placeholder="Nagpur"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Office Contact / Phone Number *
                  </label>
                  <input
                    type="text"
                    value={formData.contact?.phone || ""}
                    onChange={(e) => handleChange("contact", "phone", e.target.value)}
                    placeholder="+91 (0712) 256-8900"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Displayed in 01 — Unit Specifications and portal contact headers.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Office Landline / Alternate Number
                  </label>
                  <input
                    type="text"
                    value={formData.contact?.alternatePhone || ""}
                    onChange={(e) => handleChange("contact", "alternatePhone", e.target.value)}
                    placeholder="e.g. +91 712 1234567"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Official Email
                  </label>
                  <input
                    type="email"
                    value={formData.contact?.email || ""}
                    onChange={(e) => handleChange("contact", "email", e.target.value)}
                    placeholder="contact@agency.com"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    WhatsApp Chat Number (with country code)
                  </label>
                  <input
                    type="text"
                    value={formData.contact?.whatsappNumber || ""}
                    onChange={(e) => handleChange("contact", "whatsappNumber", e.target.value)}
                    placeholder="e.g. 919876543210"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Working Hours
                  </label>
                  <input
                    type="text"
                    value={formData.contact?.workingHours || ""}
                    onChange={(e) => handleChange("contact", "workingHours", e.target.value)}
                    placeholder="e.g. Mon - Sat: 9:30 AM - 7:00 PM"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Latitude (e.g. 21.1278)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={formData.contact?.latitude ?? ""}
                    onChange={(e) =>
                      handleChange(
                        "contact",
                        "latitude",
                        e.target.value ? parseFloat(e.target.value) : undefined
                      )
                    }
                    placeholder="e.g. 21.1278"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Longitude (e.g. 79.1396)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={formData.contact?.longitude ?? ""}
                    onChange={(e) =>
                      handleChange(
                        "contact",
                        "longitude",
                        e.target.value ? parseFloat(e.target.value) : undefined
                      )
                    }
                    placeholder="e.g. 79.1396"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                </div>
              </div>

              {/* Live Location Map Marker Preview */}
              {(formData.contact?.latitude && formData.contact?.longitude) || formData.contact?.address ? (
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <MapPin className="size-4 text-rose-600" />
                      Live Map Pin Preview (Marker drops exactly on your office coordinates)
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {formData.contact?.latitude && formData.contact?.longitude
                        ? `${formData.contact.latitude}, ${formData.contact.longitude}`
                        : "Address Query"}
                    </span>
                  </div>
                  <div className="w-full h-44 rounded-xl border border-slate-200 overflow-hidden bg-slate-100">
                    <iframe
                      src={`https://maps.google.com/maps?q=${
                        formData.contact?.latitude && formData.contact?.longitude
                          ? `${formData.contact.latitude},${formData.contact.longitude}`
                          : encodeURIComponent(formData.contact?.address || "")
                      }&z=16&output=embed`}
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      loading="lazy"
                      title="Customizer Live Map Pin Preview"
                    />
                  </div>
                </div>
              ) : null}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Google Maps Custom Embed URL (Optional Override)
                </label>
                <input
                  type="text"
                  value={formData.contact?.googleMapsEmbedUrl || ""}
                  onChange={(e) => handleChange("contact", "googleMapsEmbedUrl", e.target.value)}
                  placeholder="https://www.google.com/maps/embed?pb=..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono text-[11px]"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  If Latitude &amp; Longitude are given, the map automatically places a precise red pin at your exact office location.
                </p>
              </div>
            </div>
          )}

          {/* 5. Social Media Tab */}
          {activeTab === "social" && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Social Media Handles &amp; Links</h3>
              <p className="text-xs text-slate-500">
                These show in the public footer and on your dedicated contact page.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Facebook</label>
                  <input
                    type="text"
                    value={formData.socialLinks?.facebook || ""}
                    onChange={(e) => handleChange("socialLinks", "facebook", e.target.value)}
                    placeholder="https://facebook.com/..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Instagram</label>
                  <input
                    type="text"
                    value={formData.socialLinks?.instagram || ""}
                    onChange={(e) => handleChange("socialLinks", "instagram", e.target.value)}
                    placeholder="https://instagram.com/..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">LinkedIn</label>
                  <input
                    type="text"
                    value={formData.socialLinks?.linkedin || ""}
                    onChange={(e) => handleChange("socialLinks", "linkedin", e.target.value)}
                    placeholder="https://linkedin.com/in/..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">YouTube</label>
                  <input
                    type="text"
                    value={formData.socialLinks?.youtube || ""}
                    onChange={(e) => handleChange("socialLinks", "youtube", e.target.value)}
                    placeholder="https://youtube.com/@..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 6. Regulatory & RERA Tab */}
          {activeTab === "regulatory" && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Regulatory &amp; RERA Customization</h3>
              <p className="text-xs text-slate-500">
                Customize the authority stamp appearing on your header, hero trust strip, and footer.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  RERA Badge Title
                </label>
                <input
                  type="text"
                  value={formData.regulatory?.badgeText || ""}
                  onChange={(e) => handleChange("regulatory", "badgeText", e.target.value)}
                  placeholder="e.g. MahaRERA Approved Partner or RERA Karnataka Approved"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  RERA License / Registration Number
                </label>
                <input
                  type="text"
                  value={formData.regulatory?.registrationNumber || ""}
                  onChange={(e) => handleChange("regulatory", "registrationNumber", e.target.value)}
                  placeholder="e.g. A50500012345"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>
            </div>
          )}

          {/* 7. Footer Tab */}
          {activeTab === "footer" && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Footer Text Customizer</h3>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Footer Brand Logo (Server Upload)
                </label>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer shadow-2xs transition">
                    <Upload className="size-4 text-blue-600" />
                    <span>{uploadingFooterLogo ? "Uploading file..." : "Upload Footer Logo"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      disabled={uploadingFooterLogo}
                      onChange={(e) => handleFileUpload(e, "footerLogo")}
                      className="hidden"
                    />
                  </label>

                  {formData.footer?.logoUrl || formData.branding?.logoUrl ? (
                    <div className="flex items-center gap-2">
                      <div className="h-10 px-2 border border-slate-200 rounded flex items-center bg-slate-900">
                        <img
                          src={formData.footer?.logoUrl || formData.branding?.logoUrl}
                          alt="Footer Logo Preview"
                          className="max-h-8 max-w-[120px] object-contain"
                        />
                      </div>
                      {formData.footer?.logoUrl && (
                        <button
                          type="button"
                          onClick={() => handleChange("footer", "logoUrl", "")}
                          className="text-xs text-rose-600 hover:underline font-semibold"
                        >
                          Reset to Main Logo
                        </button>
                      )}
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-500">
                      If left empty, your main Brand Logo is automatically used in the footer.
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Custom footer logo (e.g. white or light variation for dark footers).
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Footer Brand Blurb (About the Agency)
                </label>
                <textarea
                  rows={3}
                  value={formData.footer?.aboutText || ""}
                  onChange={(e) => handleChange("footer", "aboutText", e.target.value)}
                  placeholder="Official verified customer property exchange. Curating 100% RERA-registered developments..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Copyright Text
                </label>
                <input
                  type="text"
                  value={formData.footer?.copyrightText || ""}
                  onChange={(e) => handleChange("footer", "copyrightText", e.target.value)}
                  placeholder="e.g. © 2026 Prasad Realty. All rights reserved."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          )}

          {/* 8. SEO & Metadata Tab */}
          {activeTab === "seo" && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">SEO &amp; Search Engine Metadata</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure how your public website appears in Google search results, social shares, and browser tabs.
                </p>
              </div>

              {/* Search Engine Indexing Toggle */}
              <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 cursor-pointer hover:bg-slate-50 transition">
                <input
                  type="checkbox"
                  checked={formData.seo?.robotsIndex ?? true}
                  onChange={(e) => handleChange("seo", "robotsIndex", e.target.checked)}
                  className="mt-0.5 size-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Allow search engines to index this website
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    When enabled, Google and other search engines can crawl and index your public pages and sitemap. Disable to set <span className="font-mono">noindex, nofollow</span>.
                  </div>
                </div>
              </label>

              {/* Default Meta Title & Description */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Default Meta Title
                  </label>
                  <input
                    type="text"
                    value={formData.seo?.metaTitle || ""}
                    onChange={(e) => handleChange("seo", "metaTitle", e.target.value)}
                    placeholder="e.g. Prasad Realty | RERA Verified Properties &amp; Projects in Nagpur"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Recommended: 50–60 characters. Falls back to your Company Name if left blank.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Default Meta Description
                  </label>
                  <textarea
                    rows={2}
                    value={formData.seo?.metaDescription || ""}
                    onChange={(e) => handleChange("seo", "metaDescription", e.target.value)}
                    placeholder="Explore verified residential apartments, commercial spaces, and RERA-approved projects..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Recommended: 140–160 characters for optimal search result snippets.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Comma-separated Meta Keywords
                  </label>
                  <input
                    type="text"
                    value={formData.seo?.keywords || ""}
                    onChange={(e) => handleChange("seo", "keywords", e.target.value)}
                    placeholder="e.g. real estate, apartments for sale, RERA projects, property portal"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Social Share OG Image & Favicon */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Social Share / OG Image URL
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={formData.seo?.ogImageUrl || ""}
                      onChange={(e) => handleChange("seo", "ogImageUrl", e.target.value)}
                      placeholder="https://... or upload image"
                      className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer shadow-2xs transition shrink-0">
                      <Upload className="size-3.5 text-blue-600" />
                      <span>{uploadingOgImage ? "..." : "Upload"}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        disabled={uploadingOgImage}
                        onChange={(e) => handleFileUpload(e, "ogImage")}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Shown when links are shared on WhatsApp, LinkedIn, or X (recommended 1200×630).
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Custom Favicon URL
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={formData.seo?.faviconUrl || ""}
                      onChange={(e) => handleChange("seo", "faviconUrl", e.target.value)}
                      placeholder="https://... or upload icon"
                      className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer shadow-2xs transition shrink-0">
                      <Upload className="size-3.5 text-blue-600" />
                      <span>{uploadingFavicon ? "..." : "Upload"}</span>
                      <input
                        type="file"
                        accept="image/png,image/x-icon,image/svg+xml,image/webp"
                        disabled={uploadingFavicon}
                        onChange={(e) => handleFileUpload(e, "favicon")}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Square icon displayed in browser tabs (PNG, ICO, or SVG).
                  </p>
                </div>
              </div>

              {/* Google Search Console Verification */}
              <div className="pt-2 border-t border-slate-100">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Google Search Console Verification Code
                </label>
                <input
                  type="text"
                  value={formData.seo?.googleSiteVerification || ""}
                  onChange={(e) => handleChange("seo", "googleSiteVerification", e.target.value)}
                  placeholder="e.g. google-site-verification token value"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Outputs <span className="font-mono">&lt;meta name=&quot;google-site-verification&quot; content=&quot;...&quot; /&gt;</span> on your portal pages.
                </p>
              </div>

              {/* Per-Page SEO Overrides */}
              <div className="pt-3 border-t border-slate-200 space-y-4">
                <div>
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Per-Page SEO Overrides (Optional)
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Customize titles and descriptions for individual portal sections. Leave blank to use the defaults above.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3.5 rounded-xl border border-slate-200 bg-slate-50/50">
                  <div className="md:col-span-2 text-xs font-bold text-slate-800">
                    Properties Listing Page (/portal-properties)
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Properties Page Title
                    </label>
                    <input
                      type="text"
                      value={formData.seo?.pages?.propertiesTitle || ""}
                      onChange={(e) => handleSeoPageChange("propertiesTitle", e.target.value)}
                      placeholder="e.g. Verified Properties for Sale &amp; Rent"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Properties Page Description
                    </label>
                    <input
                      type="text"
                      value={formData.seo?.pages?.propertiesDescription || ""}
                      onChange={(e) => handleSeoPageChange("propertiesDescription", e.target.value)}
                      placeholder="Browse RERA-verified apartments, plots, and commercial units..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3.5 rounded-xl border border-slate-200 bg-slate-50/50">
                  <div className="md:col-span-2 text-xs font-bold text-slate-800">
                    Projects Listing Page (/portal-projects)
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Projects Page Title
                    </label>
                    <input
                      type="text"
                      value={formData.seo?.pages?.projectsTitle || ""}
                      onChange={(e) => handleSeoPageChange("projectsTitle", e.target.value)}
                      placeholder="e.g. Upcoming &amp; Completed Real Estate Projects"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Projects Page Description
                    </label>
                    <input
                      type="text"
                      value={formData.seo?.pages?.projectsDescription || ""}
                      onChange={(e) => handleSeoPageChange("projectsDescription", e.target.value)}
                      placeholder="Explore flagship townships and residential developments..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3.5 rounded-xl border border-slate-200 bg-slate-50/50">
                  <div className="md:col-span-2 text-xs font-bold text-slate-800">
                    Contact Us Page (/portal-contact)
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Contact Page Title
                    </label>
                    <input
                      type="text"
                      value={formData.seo?.pages?.contactTitle || ""}
                      onChange={(e) => handleSeoPageChange("contactTitle", e.target.value)}
                      placeholder="e.g. Contact Our Property Advisors"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Contact Page Description
                    </label>
                    <input
                      type="text"
                      value={formData.seo?.pages?.contactDescription || ""}
                      onChange={(e) => handleSeoPageChange("contactDescription", e.target.value)}
                      placeholder="Get in touch with our office for site visits and inquiries..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 9. Real Estate News in 60 Seconds Tab */}
          {activeTab === "news" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Real Estate News in 60 Seconds (Top 5)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Add or edit up to 5 short market update reels or videos using YouTube or Instagram links (
                    {Array.isArray(formData.newsItems) ? Math.min(formData.newsItems.length, 5) : 0}/5).
                  </p>
                </div>
                <button
                  type="button"
                  disabled={
                    Array.isArray(formData.newsItems) &&
                    formData.newsItems.length >= 5
                  }
                  onClick={() => {
                    const current = Array.isArray(formData.newsItems)
                      ? formData.newsItems
                      : [];
                    if (current.length >= 5) return;
                    setFormData((prev: any) => ({
                      ...prev,
                      newsItems: [
                        ...current,
                        { title: "", category: "", url: "" },
                      ],
                    }));
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  Add News Video
                </button>
              </div>

              {(!Array.isArray(formData.newsItems) ||
                formData.newsItems.length === 0) && (
                <div className="p-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center text-xs text-slate-500">
                  No news videos added yet. Click &ldquo;Add News Video&rdquo; to add a YouTube or Instagram link.
                </div>
              )}

              <div className="space-y-3">
                {(Array.isArray(formData.newsItems) ? formData.newsItems : []).map(
                  (item: { title?: string; category?: string; url?: string }, idx: number) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          News Item #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = (formData.newsItems || []).filter(
                              (_: any, i: number) => i !== idx
                            );
                            setFormData((prev: any) => ({
                              ...prev,
                              newsItems: next,
                            }));
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                          Remove
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Headline / Title *
                          </label>
                          <input
                            type="text"
                            value={item.title || ""}
                            onChange={(e) => {
                              const next = [...(formData.newsItems || [])];
                              next[idx] = { ...next[idx], title: e.target.value };
                              setFormData((prev: any) => ({
                                ...prev,
                                newsItems: next,
                              }));
                            }}
                            placeholder="e.g. RERA Update: Stamp Duty Benefits Explained"
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Category Badge (Optional)
                          </label>
                          <input
                            type="text"
                            value={item.category || ""}
                            onChange={(e) => {
                              const next = [...(formData.newsItems || [])];
                              next[idx] = { ...next[idx], category: e.target.value };
                              setFormData((prev: any) => ({
                                ...prev,
                                newsItems: next,
                              }));
                            }}
                            placeholder="e.g. Market Update, RERA, Investment"
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            YouTube or Instagram Link *
                          </label>
                          <input
                            type="url"
                            value={item.url || ""}
                            onChange={(e) => {
                              const next = [...(formData.newsItems || [])];
                              next[idx] = { ...next[idx], url: e.target.value };
                              setFormData((prev: any) => ({
                                ...prev,
                                newsItems: next,
                              }));
                            }}
                            placeholder="https://www.youtube.com/watch?v=... or https://www.instagram.com/reel/..."
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>
          )}

          {/* 10. Testimonials Tab */}
          {activeTab === "testimonials" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      Client Testimonials &amp; Success Stories
                    </h3>
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                      {(Array.isArray(formData.testimonials)
                        ? formData.testimonials.length
                        : 0)} / {MAX_TESTIMONIALS}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Add up to {MAX_TESTIMONIALS} client reviews with YouTube or Instagram links, description, name, designation, company, and property details. Preloaded examples can be edited or replaced anytime.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`/portal-testimonials?${
                      agencySlug
                        ? `agency=${encodeURIComponent(agencySlug)}`
                        : `adminId=${encodeURIComponent(adminId)}`
                    }`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition"
                  >
                    <ExternalLink className="size-3.5" />
                    Preview Page
                  </a>
                  <button
                    type="button"
                    disabled={
                      Array.isArray(formData.testimonials) &&
                      formData.testimonials.length >= MAX_TESTIMONIALS
                    }
                    onClick={() => {
                      const current = Array.isArray(formData.testimonials)
                        ? formData.testimonials
                        : [];
                      if (current.length >= MAX_TESTIMONIALS) return;
                      setFormData((prev: any) => ({
                        ...prev,
                        testimonials: [
                          ...current,
                          {
                            name: "",
                            designation: "",
                            company: "",
                            description: "",
                            details: "",
                            videoUrl: "",
                            imageUrl: "",
                            cardStyle: "auto",
                          },
                        ],
                      }));
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition cursor-pointer"
                  >
                    <Plus className="size-3.5" />
                    Add Testimonial
                  </button>
                </div>
              </div>

              {(!Array.isArray(formData.testimonials) ||
                formData.testimonials.length === 0) && (
                <div className="p-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center text-xs text-slate-500 space-y-3">
                  <p>
                    No testimonials added yet. Click &ldquo;Add Testimonial&rdquo; or load preloaded sample stories to edit.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev: any) => ({
                        ...prev,
                        testimonials: DEFAULT_PRELOADED_TESTIMONIALS.map(
                          (item) => ({ ...item }),
                        ),
                      }))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg transition cursor-pointer"
                  >
                    Load Preloaded Samples
                  </button>
                </div>
              )}

              <div className="space-y-4">
                {(Array.isArray(formData.testimonials)
                  ? formData.testimonials
                  : []
                ).map(
                  (
                    item: {
                      name?: string;
                      designation?: string;
                      company?: string;
                      description?: string;
                      details?: string;
                      videoUrl?: string;
                      imageUrl?: string;
                      cardStyle?: "auto" | "video" | "dark_quote" | "split_accent";
                    },
                    idx: number,
                  ) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Testimonial #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = (formData.testimonials || []).filter(
                              (_: any, i: number) => i !== idx,
                            );
                            setFormData((prev: any) => ({
                              ...prev,
                              testimonials: next,
                            }));
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                          Remove
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Client Name *
                          </label>
                          <input
                            type="text"
                            value={item.name || ""}
                            onChange={(e) => {
                              const next = [...(formData.testimonials || [])];
                              next[idx] = { ...next[idx], name: e.target.value };
                              setFormData((prev: any) => ({
                                ...prev,
                                testimonials: next,
                              }));
                            }}
                            placeholder="e.g. Alex Turner"
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Designation
                          </label>
                          <input
                            type="text"
                            value={item.designation || ""}
                            onChange={(e) => {
                              const next = [...(formData.testimonials || [])];
                              next[idx] = {
                                ...next[idx],
                                designation: e.target.value,
                              };
                              setFormData((prev: any) => ({
                                ...prev,
                                testimonials: next,
                              }));
                            }}
                            placeholder="e.g. Co-Founder / Managing Director"
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Company
                          </label>
                          <input
                            type="text"
                            value={item.company || ""}
                            onChange={(e) => {
                              const next = [...(formData.testimonials || [])];
                              next[idx] = {
                                ...next[idx],
                                company: e.target.value,
                              };
                              setFormData((prev: any) => ({
                                ...prev,
                                testimonials: next,
                              }));
                            }}
                            placeholder="e.g. InnovateHub"
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            YouTube or Instagram Link (Video / Reel / Post)
                          </label>
                          <input
                            type="url"
                            value={item.videoUrl || ""}
                            onChange={(e) => {
                              const next = [...(formData.testimonials || [])];
                              next[idx] = {
                                ...next[idx],
                                videoUrl: e.target.value,
                              };
                              setFormData((prev: any) => ({
                                ...prev,
                                testimonials: next,
                              }));
                            }}
                            placeholder="https://www.youtube.com/watch?v=... or https://www.instagram.com/reel/..."
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Card Style
                          </label>
                          <select
                            value={item.cardStyle || "auto"}
                            onChange={(e) => {
                              const next = [...(formData.testimonials || [])];
                              next[idx] = {
                                ...next[idx],
                                cardStyle: e.target.value as any,
                              };
                              setFormData((prev: any) => ({
                                ...prev,
                                testimonials: next,
                              }));
                            }}
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="auto">Auto (Varied Showcase)</option>
                            <option value="video">Video / Media Spotlight</option>
                            <option value="dark_quote">Dark Editorial Quote</option>
                            <option value="split_accent">Split Photo &amp; Accent</option>
                          </select>
                        </div>

                        <div className="md:col-span-3">
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Testimonial Description / Quote *
                          </label>
                          <textarea
                            rows={3}
                            value={item.description || ""}
                            onChange={(e) => {
                              const next = [...(formData.testimonials || [])];
                              next[idx] = {
                                ...next[idx],
                                description: e.target.value,
                              };
                              setFormData((prev: any) => ({
                                ...prev,
                                testimonials: next,
                              }));
                            }}
                            placeholder="Share the client's experience, story, and feedback..."
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Additional Details (Property / Project / City / Highlight)
                          </label>
                          <input
                            type="text"
                            value={item.details || ""}
                            onChange={(e) => {
                              const next = [...(formData.testimonials || [])];
                              next[idx] = {
                                ...next[idx],
                                details: e.target.value,
                              };
                              setFormData((prev: any) => ({
                                ...prev,
                                testimonials: next,
                              }));
                            }}
                            placeholder="e.g. Acquired 4BHK Sky Residence • Wardha Road • Handover in 21 Days"
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Client Photo / Cover Image (Optional)
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={item.imageUrl || ""}
                              onChange={(e) => {
                                const next = [...(formData.testimonials || [])];
                                next[idx] = {
                                  ...next[idx],
                                  imageUrl: e.target.value,
                                };
                                setFormData((prev: any) => ({
                                  ...prev,
                                  testimonials: next,
                                }));
                              }}
                              placeholder="Image URL or upload"
                              className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
                            />
                            <label className="shrink-0 inline-flex items-center gap-1 px-2.5 py-2 text-[11px] font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer">
                              {uploadingTestimonialIdx === idx ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                <Upload className="size-3.5" />
                              )}
                              <span>Upload</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleTestimonialImageUpload(e, idx)}
                                className="hidden"
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                  ),
                )}
              </div>
            </div>
          )}

          {/* 11. Home Template Design Tab */}
          {activeTab === "templates" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Public Website Home Template Design
                </h3>
                <p className="text-xs text-slate-500">
                  Choose which layout style your public website Home page displays to visitors.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  {
                    id: "default" as const,
                    badge: "Default Template",
                    title: "Classic Editorial Blueprint",
                    description:
                      "Original editorial real estate portal layout featuring Featured Listing spotlight, searchable Curated Property Register, Interactive Floor Blueprint viewer, and Video Showcase.",
                    highlights: [
                      "01 — Featured Listing spotlight + companion cards",
                      "02 — Curated Property Register with sort & pagination",
                      "03 — Interactive Floor Blueprint & Technical Verification",
                    ],
                  },
                  {
                    id: "template1" as const,
                    badge: "Template Design 1",
                    title: "Modern Showcase Layout",
                    description:
                      "Centered New Projects & Listed Properties with top-5 city filter pills, 5-column cards, balanced Property & New Projects video showcase, and Real Estate News in 60 Seconds.",
                    highlights: [
                      "New Projects + Listed Properties (5-column single row)",
                      "Top 5 City Filter Pills & See More buttons",
                      "Property & New Projects Video Showcase + News in 60s",
                    ],
                  },
                ].map((tpl) => {
                  const selected =
                    (formData.homeTemplate || "default") === tpl.id;
                  const primaryColor =
                    formData.theme?.primaryColor || "#0e3b2e";
                  const accentColor = formData.theme?.accentColor || "#b5822c";
                  const paperColor = formData.theme?.paperColor || "#f6f2ea";

                  return (
                    <div
                      key={tpl.id}
                      onClick={() =>
                        setFormData((prev: any) => ({
                          ...prev,
                          homeTemplate: tpl.id,
                        }))
                      }
                      className={`text-left p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                        selected
                          ? "border-blue-600 bg-blue-50/60 shadow-sm"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                              selected
                                ? "bg-blue-600 text-white"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {tpl.badge}
                          </span>
                          {selected && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700">
                              <CheckCircle2 className="size-3.5" />
                              Active
                            </span>
                          )}
                        </div>

                        {/* Mini Visual Wireframe Preview */}
                        <div
                          className="rounded-lg border border-slate-200 p-2.5 space-y-2"
                          style={{ backgroundColor: paperColor }}
                        >
                          <div
                            className="h-6 rounded flex items-center justify-between px-2"
                            style={{ backgroundColor: primaryColor }}
                          >
                            <span className="w-12 h-1.5 rounded bg-white/80" />
                            <span
                              className="w-6 h-2.5 rounded"
                              style={{ backgroundColor: accentColor }}
                            />
                          </div>

                          {tpl.id === "template1" ? (
                            <div className="space-y-1.5">
                              <div className="flex justify-center gap-1">
                                {[1, 2, 3, 4].map((n) => (
                                  <span
                                    key={n}
                                    className="w-5 h-1.5 rounded-full"
                                    style={{
                                      backgroundColor:
                                        n === 1 ? accentColor : "#cbd5e1",
                                    }}
                                  />
                                ))}
                              </div>
                              <div className="grid grid-cols-5 gap-1">
                                {[1, 2, 3, 4, 5].map((n) => (
                                  <div
                                    key={n}
                                    className="h-6 rounded bg-white border border-slate-200"
                                  />
                                ))}
                              </div>
                              <div className="h-5 rounded bg-slate-900 grid grid-cols-5 gap-1 p-1">
                                {[1, 2, 3, 4, 5].map((n) => (
                                  <div
                                    key={n}
                                    className="rounded-xs bg-white/20"
                                  />
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-1.5">
                              <div className="grid grid-cols-3 gap-1">
                                <div className="col-span-2 h-7 rounded bg-white border border-slate-300" />
                                <div className="h-7 rounded bg-white border border-slate-200" />
                              </div>
                              <div className="grid grid-cols-3 gap-1">
                                {[1, 2, 3].map((n) => (
                                  <div
                                    key={n}
                                    className="h-5 rounded bg-white border border-slate-200"
                                  />
                                ))}
                              </div>
                              <div className="grid grid-cols-2 gap-1">
                                <div className="h-5 rounded bg-white border border-slate-300" />
                                <div className="h-5 rounded bg-white border border-slate-200" />
                              </div>
                            </div>
                          )}
                        </div>

                        <div>
                          <h4 className="text-sm font-bold text-slate-900">
                            {tpl.title}
                          </h4>
                          <p className="text-xs text-slate-600 leading-relaxed mt-1">
                            {tpl.description}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2.5 pt-2 border-t border-slate-200/80">
                        <ul className="space-y-1 text-[11px] text-slate-600">
                          {tpl.highlights.map((h) => (
                            <li key={h} className="flex items-start gap-1.5">
                              <span className="text-blue-600 font-bold">•</span>
                              <span>{h}</span>
                            </li>
                          ))}
                        </ul>

                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPreviewTemplateModal(tpl.id);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:border-blue-500 hover:text-blue-700 rounded-lg transition cursor-pointer"
                          >
                            <Eye className="size-3.5" />
                            <span>Preview Demo</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setFormData((prev: any) => ({
                                ...prev,
                                homeTemplate: tpl.id,
                              }));
                            }}
                            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                              selected
                                ? "bg-blue-600 text-white"
                                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                            }`}
                          >
                            {selected ? "Selected" : "Select Template"}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <div className="text-xs text-slate-500">
            Changes apply in real-time to your agency URL.
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-white border border-slate-200 rounded-lg shadow-2xs hover:bg-slate-100 transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition disabled:opacity-50 cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Saving Customization...</span>
                </>
              ) : (
                <>
                  <Save className="size-4" />
                  <span>Save Customization</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Live Template Preview Demo Modal */}
      {previewTemplateModal && (
        <div className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-6xl h-[88vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <Eye className="size-4 text-blue-600" />
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Live Preview Demo &mdash;{" "}
                    {previewTemplateModal === "template1"
                      ? "Template Design 1 (Modern Showcase)"
                      : "Default Template (Classic Editorial)"}
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Interactive live preview using your agency&apos;s real listings, projects, and branding.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={`/portal-properties?${
                    agencySlug
                      ? `agency=${encodeURIComponent(agencySlug)}&`
                      : adminId
                        ? `adminId=${encodeURIComponent(adminId)}&`
                        : ""
                  }previewTemplate=${previewTemplateModal}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition"
                >
                  <span>Open in New Tab</span>
                  <ExternalLink className="size-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setFormData((prev: any) => ({
                      ...prev,
                      homeTemplate: previewTemplateModal,
                    }));
                    setPreviewTemplateModal(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition cursor-pointer"
                >
                  <CheckCircle2 className="size-3.5" />
                  <span>Use This Template</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTemplateModal(null)}
                  className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                  aria-label="Close preview"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 bg-slate-100">
              <iframe
                src={`/portal-properties?${
                  agencySlug
                    ? `agency=${encodeURIComponent(agencySlug)}&`
                    : adminId
                      ? `adminId=${encodeURIComponent(adminId)}&`
                      : ""
                }previewTemplate=${previewTemplateModal}`}
                title="Template Preview Demo"
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

