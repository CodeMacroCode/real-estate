export function extractYouTubeVideoId(url?: string | null): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id || null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      const vParam = parsed.searchParams.get("v");
      if (vParam) return vParam;

      const segments = parsed.pathname.split("/").filter(Boolean);
      if (
        segments.length >= 2 &&
        (segments[0] === "shorts" ||
          segments[0] === "embed" ||
          segments[0] === "live")
      ) {
        return segments[1] || null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export function getInstagramEmbedUrl(url?: string | null): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    if (host !== "instagram.com" && host !== "instagr.am") {
      return null;
    }
    const segments = parsed.pathname.split("/").filter(Boolean);
    if (
      segments.length >= 2 &&
      (segments[0] === "p" || segments[0] === "reel" || segments[0] === "tv")
    ) {
      return `https://www.instagram.com/${segments[0]}/${segments[1]}/embed/`;
    }
    return null;
  } catch {
    return null;
  }
}

export function getInstagramEmbedPermalink(url?: string | null): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    if (host !== "instagram.com" && host !== "instagr.am") {
      return null;
    }
    const segments = parsed.pathname.split("/").filter(Boolean);
    if (
      segments.length >= 2 &&
      (segments[0] === "p" || segments[0] === "reel" || segments[0] === "tv")
    ) {
      return `https://www.instagram.com/${segments[0]}/${segments[1]}/?utm_source=ig_embed&utm_campaign=loading`;
    }
    return null;
  } catch {
    return null;
  }
}

export function getSocialPlatformLabel(url?: string | null): string {
  if (!url || typeof url !== "string") return "Social Post";
  const lower = url.toLowerCase();
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
    return "YouTube Video";
  }
  if (lower.includes("instagram.com")) {
    return "Instagram Reel";
  }
  if (lower.includes("facebook.com") || lower.includes("fb.watch")) {
    return "Facebook Post";
  }
  if (lower.includes("linkedin.com")) {
    return "LinkedIn Post";
  }
  return "Social Media";
}

export const MAX_SOCIAL_MEDIA_LINKS = 4;

export function normalizeSocialMediaUrls(
  urls?: unknown,
  legacyUrl?: string | null,
): string[] {
  const list: string[] = [];
  if (Array.isArray(urls)) {
    for (const item of urls) {
      if (typeof item === "string" && item.trim()) {
        list.push(item.trim());
      }
    }
  }
  if (typeof legacyUrl === "string" && legacyUrl.trim()) {
    list.push(legacyUrl.trim());
  }
  return Array.from(new Set(list)).slice(0, MAX_SOCIAL_MEDIA_LINKS);
}
