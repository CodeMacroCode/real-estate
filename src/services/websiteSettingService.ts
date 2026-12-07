import { connectToDatabase } from "@/lib/mongodb/db";
import {
  WebsiteSetting,
  IWebsiteSettingDocument,
} from "@/models/WebsiteSetting";
import { User } from "@/models/User";
import mongoose from "mongoose";

export async function getWebsiteSettingsByAdminId(adminId: string) {
  await connectToDatabase();
  const setting = await WebsiteSetting.findOne({
    adminId: new mongoose.Types.ObjectId(adminId),
  }).lean();

  if (setting) {
    // Deep clone to a clean plain JSON object with no MongoDB ObjectIds or buffers
    return JSON.parse(
      JSON.stringify(setting, (key, value) => {
        if (value && typeof value === "object" && value._bsontype === "ObjectID") {
          return value.toString();
        }
        return value;
      })
    );
  }

  // Fallback to clean blank defaults (no pre-filled copy text)
  const adminUser = await User.findById(adminId).lean();
  const defaultObj = {
    adminId: adminId.toString(),
    branding: {
      companyName:
        adminUser?.agencyName || adminUser?.name || "",
      tagline: "",
      logoUrl: "",
    },
    hero: {
      eyebrowText: "",
      headline: "",
      subheadline: "",
      bannerType: "default_svg",
      customBannerUrl: "",
      coverImageUrl: "",
      coverAspectRatio: "auto",
      coverImageOpacity: 100,
      coverOverlayOpacity: 60,
      trustBadges: [],
    },
    contact: {
      address: "",
      city: "",
      pincode: "",
      phone: "",
      alternatePhone: "",
      email: "",
      whatsappNumber: "",
      googleMapsEmbedUrl: "",
      workingHours: "",
      latitude: undefined,
      longitude: undefined,
    },
    socialLinks: {
      facebook: "",
      instagram: "",
      linkedin: "",
      youtube: "",
      twitter: "",
    },
    theme: {
      primaryColor: "#0e3b2e",
      deepColor: "#0b2d22",
      accentColor: "#b5822c",
      paperColor: "#f6f2ea",
    },
    regulatory: {
      badgeText: "",
      registrationNumber: "",
      disclaimerText: "",
    },
    footer: {
      aboutText: "",
      copyrightText: "",
      logoUrl: "",
    },
    aboutUs: {
      eyebrowText: "",
      headline: "",
      story: "",
      missionTitle: "",
      missionDescription: "",
      visionTitle: "",
      visionDescription: "",
      bannerImageUrl: "",
      yearsExperience: "",
      propertiesSoldCount: "",
      happyClientsCount: "",
      teamSizeCount: "",
      highlights: [],
    },
    newsItems: [],
    testimonials: [],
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
    homeTemplate: "default",
  };

  return JSON.parse(JSON.stringify(defaultObj));
}

export async function upsertWebsiteSettings(
  adminId: string,
  payload: Partial<IWebsiteSettingDocument>,
) {
  await connectToDatabase();
  const existingHero = (payload.hero || {}) as Partial<IWebsiteSettingDocument["hero"]>;
  const clampChars = (val: unknown, max = 30) => {
    const str = String(val ?? "");
    return str.length > max ? str.slice(0, max) : str;
  };

  const normalizedHero = {
    eyebrowText: clampChars(existingHero.eyebrowText, 30),
    headline: clampChars(existingHero.headline, 30),
    subheadline: clampChars(existingHero.subheadline, 30),
    bannerType: existingHero.bannerType || "default_svg",
    customBannerUrl: existingHero.customBannerUrl ?? "",
    coverImageUrl: existingHero.coverImageUrl ?? "",
    coverAspectRatio: existingHero.coverAspectRatio || "auto",
    coverImageOpacity:
      typeof existingHero.coverImageOpacity === "number"
        ? existingHero.coverImageOpacity
        : 100,
    coverOverlayOpacity:
      typeof existingHero.coverOverlayOpacity === "number"
        ? existingHero.coverOverlayOpacity
        : 60,
    trustBadges: Array.isArray(existingHero.trustBadges)
      ? existingHero.trustBadges
      : [],
  };

  const existingAbout = (payload.aboutUs || {}) as Partial<
    NonNullable<IWebsiteSettingDocument["aboutUs"]>
  >;
  const normalizedAboutUs = {
    eyebrowText: existingAbout.eyebrowText ?? "",
    headline: existingAbout.headline ?? "",
    story: existingAbout.story ?? "",
    missionTitle: existingAbout.missionTitle ?? "",
    missionDescription: existingAbout.missionDescription ?? "",
    visionTitle: existingAbout.visionTitle ?? "",
    visionDescription: existingAbout.visionDescription ?? "",
    bannerImageUrl: existingAbout.bannerImageUrl ?? "",
    yearsExperience: existingAbout.yearsExperience ?? "",
    propertiesSoldCount: existingAbout.propertiesSoldCount ?? "",
    happyClientsCount: existingAbout.happyClientsCount ?? "",
    teamSizeCount: existingAbout.teamSizeCount ?? "",
    highlights: Array.isArray(existingAbout.highlights)
      ? existingAbout.highlights.map((h) => ({
          title: h?.title ?? "",
          description: h?.description ?? "",
        }))
      : [],
  };

  const normalizedNewsItems = Array.isArray(payload.newsItems)
    ? payload.newsItems
        .map((item) => ({
          title: String(item?.title || "").trim(),
          category: String(item?.category || "").trim(),
          url: String(item?.url || "").trim(),
        }))
        .filter((item) => Boolean(item.url || item.title))
        .slice(0, 5)
    : [];

  const validCardStyles = new Set(["auto", "video", "dark_quote", "split_accent"]);
  const normalizedTestimonials = Array.isArray(payload.testimonials)
    ? payload.testimonials
        .map((item) => ({
          name: String(item?.name || "").trim(),
          designation: String(item?.designation || "").trim(),
          company: String(item?.company || "").trim(),
          description: String(item?.description || "").trim(),
          details: String(item?.details || "").trim(),
          videoUrl: String(item?.videoUrl || "").trim(),
          imageUrl: String(item?.imageUrl || "").trim(),
          cardStyle: validCardStyles.has(String(item?.cardStyle || ""))
            ? (item?.cardStyle as "auto" | "video" | "dark_quote" | "split_accent")
            : ("auto" as const),
        }))
        .filter((item) =>
          Boolean(item.name || item.description || item.videoUrl),
        )
        .slice(0, 10)
    : [];

  const existingNav = (payload.navbarVisibility || {}) as Record<
    string,
    unknown
  >;
  const normalizedNavbarVisibility = {
    home: existingNav.home !== false,
    buy: existingNav.buy !== false,
    rent: existingNav.rent !== false,
    properties: existingNav.properties !== false,
    projects: existingNav.projects !== false,
    about: existingNav.about !== false,
    testimonials: existingNav.testimonials !== false,
    contact: existingNav.contact !== false,
  };

  const normalizedHomeTemplate =
    payload.homeTemplate === "template1" ? "template1" : "default";

  const updated = await WebsiteSetting.findOneAndUpdate(
    { adminId: new mongoose.Types.ObjectId(adminId) },
    {
      $set: {
        branding: payload.branding,
        hero: normalizedHero,
        contact: payload.contact,
        socialLinks: payload.socialLinks,
        theme: payload.theme,
        regulatory: payload.regulatory,
        footer: payload.footer,
        aboutUs: normalizedAboutUs,
        newsItems: normalizedNewsItems,
        testimonials: normalizedTestimonials,
        navbarVisibility: normalizedNavbarVisibility,
        homeTemplate: normalizedHomeTemplate,
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true, strict: false },
  ).lean();

  return updated;
}
