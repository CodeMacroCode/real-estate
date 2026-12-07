import { NextRequest } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/mongodb/db";
import { StoredFile } from "@/models/StoredFile";
import { jsonResponse, errorResponse } from "@/lib/apiResponse";
import fs from "fs";
import path from "path";
import sharp from "sharp";

export const dynamic = "force-dynamic";

const IMAGE_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".svg",
  ".gif",
  ".avif",
  ".bmp",
  ".tiff",
  ".tif",
  ".heic",
  ".heif",
]);

// Allowed mime types & extensions: images (jpg, jpeg, png, webp, svg, gif, avif, bmp, tiff, heic, heif), pdf, doc, docx
const ALLOWED_EXTENSIONS = new Set([
  ...IMAGE_EXTENSIONS,
  ".pdf",
  ".doc",
  ".docx",
]);

export async function POST(req: NextRequest) {
  try {
    const authContext = await getAuthenticatedContext(req);
    if (!authContext) {
      return errorResponse("Unauthorized", 401);
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return errorResponse("No file provided in form data", 400);
    }

    const originalName = file.name || "document";
    const ext = path.extname(originalName).toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return errorResponse(
        `Invalid file type (${ext}). Supported: JPG, JPEG, PNG, WEBP, SVG, GIF, PDF, DOC, DOCX`,
        400,
      );
    }

    // Limit size to 15MB for serverless database persistence
    const MAX_SIZE = 15 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return errorResponse("File size exceeds 15MB limit", 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    let buffer: Buffer = Buffer.from(arrayBuffer);
    let finalExt = ext;
    let finalMime = file.type || "application/octet-stream";
    const baseName = path.basename(originalName, ext) || "image";
    let finalOriginalName = originalName;

    const isImageUpload =
      IMAGE_EXTENSIONS.has(ext) ||
      (file.type && file.type.toLowerCase().startsWith("image/"));

    if (isImageUpload) {
      try {
        buffer = await sharp(buffer, {
          animated: ext === ".gif" || ext === ".webp",
        })
          .rotate()
          .webp({ quality: 85 })
          .toBuffer();
        finalExt = ".webp";
        finalMime = "image/webp";
        finalOriginalName = `${baseName}.webp`;
      } catch (convertErr) {
        console.warn("WebP conversion failed, storing original image:", convertErr);
      }
    }

    // 1. Try local disk write if possible (for local cache & fast access)
    let savedFileName = "";
    try {
      const uploadsDir = path.join(process.cwd(), "public", "uploads", "invoices");
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      const safeBaseName = baseName
        .replace(/[^a-zA-Z0-9_-]/g, "_")
        .slice(0, 50);
      const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      savedFileName = `${safeBaseName}_${uniqueSuffix}${finalExt}`;
      const destinationPath = path.join(uploadsDir, savedFileName);

      fs.writeFileSync(destinationPath, buffer);
    } catch (localErr) {
      console.warn("Local disk write unavailable:", localErr);
    }

    // 2. ALWAYS persist to MongoDB StoredFile
    // This guarantees images and files are immediately accessible via /api/files/[id]
    // on all serverless, containerized, and standalone Next.js deployments without 404s.
    await connectToDatabase();
    const base64Data = buffer.toString("base64");

    const storedDoc = await StoredFile.create({
      fileName: savedFileName || finalOriginalName,
      mimeType: finalMime,
      data: base64Data,
      size: buffer.length,
      uploadedById: authContext.user._id,
    });

    const fileUrl = `/api/files/${storedDoc._id.toString()}`;

    return jsonResponse({
      fileUrl,
      fileName: finalOriginalName,
      fileSize: buffer.length,
      size: buffer.length,
      mimeType: finalMime,
      extension: finalExt,
    });
  } catch (error: any) {
    console.error("File upload error:", error);
    return errorResponse(
      error.message || "Failed to upload file to server",
      500,
    );
  }
}
