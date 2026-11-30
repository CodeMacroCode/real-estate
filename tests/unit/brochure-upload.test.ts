import { describe, expect, it } from "vitest";
import { isPdfAsset, withDownloadQuery } from "@/lib/uploadWithProgress";
import { extractPropertyFormState } from "@/lib/propertyFormHelpers";
import { Property } from "@/models/Property";

describe("Brochure upload & download helpers", () => {
  it("detects PDF assets by mimeType or URL extension", () => {
    expect(isPdfAsset("/api/files/123", "application/pdf")).toBe(true);
    expect(isPdfAsset("/uploads/brochure.pdf")).toBe(true);
    expect(isPdfAsset("/api/files/123", "image/png")).toBe(false);
    expect(isPdfAsset("/uploads/brochure.webp", "image/webp")).toBe(false);
  });

  it("appends download=1 for /api/files URLs", () => {
    expect(withDownloadQuery("/api/files/abc123")).toBe(
      "/api/files/abc123?download=1",
    );
    expect(withDownloadQuery("/api/files/abc123?v=2")).toBe(
      "/api/files/abc123?v=2&download=1",
    );
    expect(withDownloadQuery("https://example.com/file.pdf")).toBe(
      "https://example.com/file.pdf",
    );
  });

  it("extracts brochureUrl and brochureMimeType in extractPropertyFormState", () => {
    const state = extractPropertyFormState({
      title: "Skyline Villa",
      media: {
        images: ["/api/files/img1"],
        brochureUrl: "/api/files/brochure1",
        brochureMimeType: "application/pdf",
      },
    });
    expect(state.brochureUrl).toBe("/api/files/brochure1");
    expect(state.brochureMimeType).toBe("application/pdf");
  });

  it("defines media.brochureUrl and media.brochureMimeType on Property schema", () => {
    expect(Property.schema.path("media.brochureUrl")).toBeDefined();
    expect(Property.schema.path("media.brochureMimeType")).toBeDefined();
  });
});
