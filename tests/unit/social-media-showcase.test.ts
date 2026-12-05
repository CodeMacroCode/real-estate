import { describe, expect, it } from "vitest";
import {
  extractYouTubeVideoId,
  getInstagramEmbedPermalink,
  getInstagramEmbedUrl,
  getSocialPlatformLabel,
  getYouTubeThumbnailUrl,
  normalizeSocialMediaUrls,
} from "@/lib/socialMediaUtils";

describe("socialMediaUtils", () => {
  it("extracts YouTube video IDs from watch, youtu.be, shorts, and embed URLs", () => {
    expect(
      extractYouTubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    ).toBe("dQw4w9WgXcQ");
    expect(extractYouTubeVideoId("https://youtu.be/dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ",
    );
    expect(
      extractYouTubeVideoId("https://www.youtube.com/shorts/abc123XYZ"),
    ).toBe("abc123XYZ");
    expect(
      extractYouTubeVideoId("https://www.youtube.com/embed/xyz987"),
    ).toBe("xyz987");
    expect(
      extractYouTubeVideoId("https://www.instagram.com/reel/C12345/"),
    ).toBeNull();
  });

  it("builds YouTube thumbnail URL and detects social platform labels", () => {
    expect(getYouTubeThumbnailUrl("dQw4w9WgXcQ")).toBe(
      "https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
    );
    expect(getSocialPlatformLabel("https://youtu.be/abc")).toBe(
      "YouTube Video",
    );
    expect(getSocialPlatformLabel("https://www.instagram.com/reel/abc")).toBe(
      "Instagram Reel",
    );
    expect(getSocialPlatformLabel("https://www.facebook.com/reel/abc")).toBe(
      "Facebook Post",
    );
  });

  it("normalizes multiple social media URLs with legacy single URL fallback and deduplication", () => {
    expect(
      normalizeSocialMediaUrls(
        [" https://youtu.be/abc ", "https://instagram.com/reel/1", ""],
        "https://youtu.be/abc",
      ),
    ).toEqual(["https://youtu.be/abc", "https://instagram.com/reel/1"]);

    expect(
      normalizeSocialMediaUrls(undefined, "https://youtu.be/legacy"),
    ).toEqual(["https://youtu.be/legacy"]);

    expect(
      normalizeSocialMediaUrls([
        "https://youtu.be/1",
        "https://youtu.be/2",
        "https://youtu.be/3",
        "https://youtu.be/4",
        "https://youtu.be/5",
      ]),
    ).toHaveLength(4);
  });

  it("extracts Instagram embed permalinks for /p/, /reel/, and /tv/ URLs", () => {
    expect(
      getInstagramEmbedPermalink("https://www.instagram.com/p/CaUsPbUquKV/"),
    ).toBe(
      "https://www.instagram.com/p/CaUsPbUquKV/?utm_source=ig_embed&utm_campaign=loading",
    );
    expect(
      getInstagramEmbedPermalink("https://instagram.com/reel/XYZ987/?igsh=abc"),
    ).toBe(
      "https://www.instagram.com/reel/XYZ987/?utm_source=ig_embed&utm_campaign=loading",
    );
    expect(
      getInstagramEmbedPermalink("https://www.youtube.com/watch?v=q3lX2p_Uy9I"),
    ).toBeNull();

    expect(
      getInstagramEmbedUrl("https://www.instagram.com/p/CaUsPbUquKV/"),
    ).toBe("https://www.instagram.com/p/CaUsPbUquKV/embed/");
    expect(
      getInstagramEmbedUrl("https://instagram.com/reel/XYZ987/?igsh=abc"),
    ).toBe("https://www.instagram.com/reel/XYZ987/embed/");
  });
});
