import { normalizeSocialMediaUrls } from "@/lib/socialMediaUtils";

export interface PropertyFloorPlanItem {
  floorName: string;
  floorNumber?: number;
  planImageUrl: string;
  showOnWebsite?: boolean;
  hotspots?: Array<{
    id?: string;
    xPercent: number;
    yPercent: number;
    title: string;
    subtitle?: string;
    category?: string;
  }>;
}

export interface PropertyFormValues {
  title: string;
  propertyCategory: string;
  propertyType: string;
  transactionType: string;
  status: string;
  ownerId: string;
  city: string;
  address: string;
  googleMapsEmbedUrl: string;
  socialMediaUrls: string[];
  aboutUs: string;
  price: number;
  pricePerUnitArea: number;
  pricingMode: "overall" | "per_sqft";
  priceNote: string;
  monthlyRent: number;
  carpetArea: number;
  areaUnit: string;
  areaDescription: string;
  bedrooms: number;
  bathrooms: number;
  furnishing: string;
  showFurnishingOnWebsite: boolean;
  showBedroomsOnWebsite: boolean;
  showBathroomsOnWebsite: boolean;
  amenities: string[];
  publishOnWebsite: boolean;
}

export interface SelectOptionLike {
  value: string;
  label: string;
}

export const DEFAULT_PROPERTY_FORM_DATA: PropertyFormValues = {
  title: "",
  propertyCategory: "Residential",
  propertyType: "apartment",
  transactionType: "Sale",
  status: "Available",
  ownerId: "",
  city: "Bengaluru",
  address: "",
  googleMapsEmbedUrl: "",
  socialMediaUrls: [],
  aboutUs: "",
  price: 0,
  pricePerUnitArea: 0,
  pricingMode: "overall",
  priceNote: "",
  monthlyRent: 0,
  carpetArea: 0,
  areaUnit: "Sq. Ft.",
  areaDescription: "",
  bedrooms: 3,
  bathrooms: 2,
  furnishing: "Unfurnished",
  showFurnishingOnWebsite: true,
  showBedroomsOnWebsite: true,
  showBathroomsOnWebsite: true,
  amenities: [],
  publishOnWebsite: true,
};

function normalizeToken(value: string): string {
  return value.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

const NON_RESIDENTIAL_PROPERTY_TYPE_SLUGS = new Set([
  "commercial_office",
  "office_space",
  "retail_shop",
  "retail_shop_showroom",
  "showroom",
  "warehouse",
  "warehouse_godown",
  "godown",
  "industrial_property",
  "industrial",
  "commercial_land",
  "agricultural_land",
  "agricultural_land_farm",
  "agriculture_land",
  "agriculture_land_farm",
  "farm_land",
  "farm",
  "na_plot",
  "residential_plot",
  "commercial_plot",
  "plot",
  "land",
  "pre_leased_commercial",
  "pre_leased",
  "income_generating_property",
  "income_generating",
]);

const COMMERCIAL_TOKENS = new Set([
  "retailshop",
  "retailshopshowroom",
  "showroom",
  "commercialoffice",
  "officespace",
  "office",
  "warehouse",
  "warehousegodown",
  "godown",
  "industrialproperty",
  "industrial",
  "commercial",
]);

const LAND_TOKENS = new Set([
  "commercialland",
  "commercialplot",
  "agriculturalland",
  "agriculturallandfarm",
  "agricultureland",
  "agriculturelandfarm",
  "farmland",
  "farm",
  "naplot",
  "residentialplot",
  "plot",
  "land",
]);

const SPECIAL_INVESTMENT_TOKENS = new Set([
  "preleasedcommercial",
  "preleased",
  "incomegeneratingproperty",
  "incomegenerating",
]);

export type InferredPropertyCategory =
  | "Residential"
  | "Commercial"
  | "Land"
  | "Special Investment";

/**
 * Infers the PropertyCategory from a Property Type slug or label.
 */
export function inferPropertyCategory(
  propertyType?: string | null,
): InferredPropertyCategory {
  if (!propertyType || typeof propertyType !== "string") return "Residential";
  const token = normalizeToken(propertyType);
  if (!token) return "Residential";

  if (
    SPECIAL_INVESTMENT_TOKENS.has(token) ||
    token.includes("preleased") ||
    token.includes("incomegenerating")
  ) {
    return "Special Investment";
  }
  if (
    LAND_TOKENS.has(token) ||
    token.includes("plot") ||
    token.includes("land") ||
    token.includes("farm")
  ) {
    return "Land";
  }
  if (
    COMMERCIAL_TOKENS.has(token) ||
    token.includes("retail") ||
    token.includes("showroom") ||
    token.includes("office") ||
    token.includes("warehouse") ||
    token.includes("godown") ||
    token.includes("industrial") ||
    token.includes("commercial")
  ) {
    return "Commercial";
  }
  return "Residential";
}

/**
 * Resolves the effective category, correcting legacy records that were saved
 * with the default "Residential" category despite having a Commercial/Land type.
 */
export function resolveEffectivePropertyCategory(
  propertyType?: string | null,
  savedCategory?: string | null,
): InferredPropertyCategory {
  const inferred = inferPropertyCategory(propertyType);
  if (!savedCategory || savedCategory === "Residential") {
    return inferred;
  }
  if (
    savedCategory === "Commercial" ||
    savedCategory === "Land" ||
    savedCategory === "Special Investment"
  ) {
    return savedCategory;
  }
  return inferred;
}

/**
 * Returns true for commercial, industrial, warehouse, land/NA plot, and
 * investment property types that should not collect or display Furnishing,
 * Bedrooms/BHK, Bathrooms, or residential Property Amenities.
 */
export function shouldHideResidentialSpecsSection(
  propertyType?: string | null,
): boolean {
  if (!propertyType || typeof propertyType !== "string") return false;
  const slug = propertyType
    .trim()
    .toLowerCase()
    .replace(/[\s/&-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");

  if (NON_RESIDENTIAL_PROPERTY_TYPE_SLUGS.has(slug)) {
    return true;
  }

  return (
    slug.includes("commercial_office") ||
    slug.includes("retail_shop") ||
    slug.includes("showroom") ||
    slug.includes("warehouse") ||
    slug.includes("godown") ||
    slug.includes("industrial") ||
    slug.includes("commercial_land") ||
    slug.includes("agricultur") ||
    slug.includes("plot") ||
    slug === "land" ||
    slug.endsWith("_land") ||
    slug.includes("pre_leased") ||
    slug.includes("income_generat")
  );
}

/**
 * Returns true when the property/project type is a Plot or Land type
 * (Commercial Plot, Residential Plot, NA Plot, Commercial Land, Agricultural Land, etc.)
 * where Price Valuation Mode is locked to Per Sq. Ft.
 */
export function isPlotPropertyType(propertyType?: string | null): boolean {
  if (!propertyType || typeof propertyType !== "string") return false;
  const token = normalizeToken(propertyType);
  return (
    token === "plot" ||
    token === "naplot" ||
    token === "commercialplot" ||
    token === "residentialplot" ||
    token.includes("plot") ||
    token === "land" ||
    token === "commercialland" ||
    token === "agriculturalland" ||
    token === "agricultureland" ||
    token === "farmland" ||
    token.endsWith("land") ||
    token.includes("agricultur")
  );
}

export interface PropertyAreaMeta {
  formLabel: string;
  shortLabel: string;
  placeholder: string;
  unitLabel: string;
}

/**
 * Returns the contextual area/size label for a given property or project type
 * (e.g. Plot Size for plots, Land Area for land/farms, Warehouse Area for
 * warehouses, Built-up Area for commercial spaces, Carpet/Total Area for residential).
 */
export function getPropertyAreaMeta(
  propertyType?: string | null,
  pricingMode?: "overall" | "per_sqft",
): PropertyAreaMeta {
  const token = propertyType ? normalizeToken(propertyType) : "";

  if (token.includes("plot")) {
    return {
      formLabel: "Plot Size (Sq. Ft.)",
      shortLabel: "Plot Size",
      placeholder: "e.g. 2400",
      unitLabel: "Sq. Ft.",
    };
  }

  if (
    token === "land" ||
    token === "commercialland" ||
    token.includes("agricultur") ||
    token.includes("farm") ||
    token.endsWith("land")
  ) {
    return {
      formLabel: "Land Area (Sq. Ft.)",
      shortLabel: "Land Area",
      placeholder: "e.g. 10000",
      unitLabel: "Sq. Ft.",
    };
  }

  if (
    token.includes("warehouse") ||
    token.includes("godown") ||
    token.includes("industrial")
  ) {
    return {
      formLabel: "Warehouse / Built-up Area (Sq. Ft.)",
      shortLabel: "Warehouse Area",
      placeholder: "e.g. 5000",
      unitLabel: "Sq. Ft.",
    };
  }

  if (
    token.includes("office") ||
    token.includes("retail") ||
    token.includes("shop") ||
    token.includes("showroom") ||
    token.includes("coworking") ||
    token.includes("preleased") ||
    token.includes("incomegenerat") ||
    token === "commercial"
  ) {
    return {
      formLabel: "Built-up Area (Sq. Ft.)",
      shortLabel: "Built-up Area",
      placeholder: "e.g. 1500",
      unitLabel: "Sq. Ft.",
    };
  }

  return {
    formLabel:
      pricingMode === "per_sqft"
        ? "Total Area (Sq. Ft.)"
        : "Carpet Area (Sq. Ft.)",
    shortLabel: pricingMode === "per_sqft" ? "Total Area" : "Carpet Area",
    placeholder: "e.g. 1250",
    unitLabel: "Sq. Ft.",
  };
}

/**
 * Matches a stored furnishing or master value against active SelectOptions,
 * tolerating case and hyphen/space differences (e.g. "Semi-Furnished" vs "Semi Furnished").
 */
export function resolveMatchingSelectValue(
  rawValue: string | undefined | null,
  options: SelectOptionLike[],
  fallback: string,
): string {
  const trimmed = typeof rawValue === "string" ? rawValue.trim() : "";
  if (!trimmed) return fallback;

  const exact = options.find((opt) => opt.value === trimmed);
  if (exact) return exact.value;

  const byLabel = options.find(
    (opt) => opt.label.trim().toLowerCase() === trimmed.toLowerCase(),
  );
  if (byLabel) return byLabel.value;

  const targetNorm = normalizeToken(trimmed);
  const byNorm = options.find(
    (opt) =>
      normalizeToken(opt.value) === targetNorm ||
      normalizeToken(opt.label) === targetNorm,
  );
  return byNorm ? byNorm.value : trimmed;
}

/** Checks whether an amenity label is currently selected (case & whitespace insensitive). */
export function isAmenitySelected(
  selected: string[],
  candidateLabel: string,
): boolean {
  const target = candidateLabel.trim().toLowerCase();
  if (!target) return false;
  return selected.some((item) => item.trim().toLowerCase() === target);
}

/** Adds or removes an amenity label without leaving case-variant duplicates behind. */
export function toggleAmenitySelection(
  selected: string[],
  candidateLabel: string,
): string[] {
  const target = candidateLabel.trim().toLowerCase();
  if (!target) return selected;

  if (isAmenitySelected(selected, candidateLabel)) {
    return selected.filter((item) => item.trim().toLowerCase() !== target);
  }
  return [...selected, candidateLabel.trim()];
}

/** Returns any already-saved amenities not present in the currently rendered master chips. */
export function getExtraSavedAmenities(
  selected: string[],
  visibleOptionLabels: string[],
): string[] {
  const visibleSet = new Set(
    visibleOptionLabels.map((label) => label.trim().toLowerCase()),
  );
  return selected.filter((item) => {
    const norm = item.trim().toLowerCase();
    return Boolean(norm) && !visibleSet.has(norm);
  });
}

function toFiniteNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/**
 * Extracts normalized Edit modal form values from either an SSR table item
 * or a full document returned by GET /api/properties/[id].
 */
export function extractPropertyFormState(
  raw: Record<string, any>,
  furnishingOptions: SelectOptionLike[] = [],
): {
  formData: PropertyFormValues;
  selectedOwnerLabel: string;
  existingImages: string[];
  floorPlans: PropertyFloorPlanItem[];
  brochureUrl: string;
  brochureMimeType: string;
} {
  const ownerObj =
    raw.owner && typeof raw.owner === "object"
      ? raw.owner
      : raw.ownerId && typeof raw.ownerId === "object"
        ? raw.ownerId
        : null;

  const ownerId =
    ownerObj?._id != null
      ? String(ownerObj._id)
      : typeof raw.ownerId === "string"
        ? raw.ownerId
        : "";

  const selectedOwnerLabel = ownerObj?.name
    ? `${ownerObj.name} (${ownerObj.mobile || ""})`
    : "";

  const rawBedrooms = raw.residentialSpecs?.bedrooms ?? raw.bedrooms;
  const rawBathrooms = raw.residentialSpecs?.bathrooms ?? raw.bathrooms;
  const rawFurnishing =
    raw.residentialSpecs?.furnishing ?? raw.furnishing ?? "Unfurnished";

  const rawAmenities: string[] = Array.isArray(raw.amenities)
    ? Array.from(
        new Set(
          raw.amenities
            .filter((item: unknown): item is string => typeof item === "string")
            .map((item: string) => item.trim())
            .filter(Boolean),
        ),
      )
    : [];

  const formData: PropertyFormValues = {
    title: typeof raw.title === "string" ? raw.title : "",
    propertyCategory: resolveEffectivePropertyCategory(
      raw.propertyType || "apartment",
      raw.propertyCategory,
    ),
    propertyType: raw.propertyType || "apartment",
    transactionType: raw.transactionType || "Sale",
    status: raw.status || "Available",
    ownerId,
    city: raw.location?.city || "Bengaluru",
    address: raw.location?.address || "",
    googleMapsEmbedUrl: raw.location?.googleMapsEmbedUrl || "",
    socialMediaUrls: normalizeSocialMediaUrls(
      raw.media?.socialMediaUrls,
      raw.media?.socialMediaUrl,
    ),
    aboutUs: typeof raw.aboutUs === "string" ? raw.aboutUs : "",
    price: toFiniteNumber(raw.pricing?.price, 0),
    pricePerUnitArea: toFiniteNumber(raw.pricing?.pricePerUnitArea, 0),
    pricingMode:
      raw.pricing?.pricingMode === "per_sqft" ? "per_sqft" : "overall",
    priceNote: typeof raw.pricing?.priceNote === "string" ? raw.pricing.priceNote : "",
    monthlyRent: toFiniteNumber(raw.pricing?.monthlyRent, 0),
    carpetArea: toFiniteNumber(raw.areaDetails?.carpetArea, 0),
    areaUnit: raw.areaDetails?.areaUnit || "Sq. Ft.",
    areaDescription:
      typeof raw.areaDetails?.areaDescription === "string"
        ? raw.areaDetails.areaDescription
        : "",
    bedrooms: toFiniteNumber(rawBedrooms, 0),
    bathrooms: toFiniteNumber(rawBathrooms, 0),
    furnishing: resolveMatchingSelectValue(
      rawFurnishing,
      furnishingOptions,
      "Unfurnished",
    ),
    showFurnishingOnWebsite:
      raw.residentialSpecs?.showFurnishingOnWebsite !== false,
    showBedroomsOnWebsite:
      raw.residentialSpecs?.showBedroomsOnWebsite !== false,
    showBathroomsOnWebsite:
      raw.residentialSpecs?.showBathroomsOnWebsite !== false,
    amenities: rawAmenities,
    publishOnWebsite: Boolean(raw.publishing?.publishOnWebsite),
  };

  return {
    formData,
    selectedOwnerLabel,
    existingImages: Array.isArray(raw.media?.images) ? raw.media.images : [],
    floorPlans: Array.isArray(raw.media?.floorPlanMaps)
      ? raw.media.floorPlanMaps.map((fp: any) => ({
          ...fp,
          showOnWebsite: fp?.showOnWebsite !== false,
        }))
      : [],
    brochureUrl: typeof raw.media?.brochureUrl === "string" ? raw.media.brochureUrl : "",
    brochureMimeType:
      typeof raw.media?.brochureMimeType === "string" ? raw.media.brochureMimeType : "",
  };
}

/**
 * Validates that an optional Google Maps Embed Location input is either blank,
 * a valid Google Maps Embed URL (/maps/embed or output=embed), or an <iframe>
 * snippet whose src points to a valid Google Maps Embed URL.
 */
export function validateGoogleMapsEmbedInput(raw?: string | null): {
  valid: boolean;
  embedUrl: string;
  error?: string;
} {
  if (!raw || typeof raw !== "string" || !raw.trim()) {
    return { valid: true, embedUrl: "" };
  }

  const trimmed = raw.trim();
  let candidateUrl = "";

  if (trimmed.toLowerCase().includes("<iframe")) {
    const srcMatch = trimmed.match(/src=["'](.*?)["']/i);
    if (!srcMatch || !srcMatch[1]?.trim()) {
      return {
        valid: false,
        embedUrl: "",
        error:
          'Invalid <iframe> code: missing a valid src="..." Google Maps embed URL.',
      };
    }
    candidateUrl = srcMatch[1].trim();
  } else {
    candidateUrl = trimmed;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidateUrl);
  } catch {
    return {
      valid: false,
      embedUrl: "",
      error:
        "Invalid format. Paste a Google Maps Embed URL (https://www.google.com/maps/embed?...) or <iframe> embed code.",
    };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return {
      valid: false,
      embedUrl: "",
      error: "Google Maps Embed URL must start with https:// or http://.",
    };
  }

  const host = parsed.hostname.toLowerCase();
  const isGoogleMapsHost =
    host === "www.google.com" ||
    host === "google.com" ||
    host === "maps.google.com" ||
    host.endsWith(".google.com");

  const isEmbedPath =
    parsed.pathname.startsWith("/maps/embed") ||
    parsed.searchParams.get("output") === "embed";

  if (!isGoogleMapsHost || !isEmbedPath) {
    return {
      valid: false,
      embedUrl: "",
      error:
        "Only Google Maps Embed URLs (/maps/embed or output=embed) or <iframe> embed codes are allowed.",
    };
  }

  return { valid: true, embedUrl: candidateUrl };
}
