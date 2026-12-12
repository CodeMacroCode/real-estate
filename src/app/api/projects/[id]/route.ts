import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/policies/permissionPolicy";
import { connectToDatabase } from "@/lib/mongodb/db";
import { Project } from "@/models/Project";
import { ProjectUnit } from "@/models/ProjectUnit";
import { jsonResponse, errorResponse } from "@/lib/apiResponse";
import { recordAuditEvent } from "@/services/auditService";
import { getProjectStructureTree, recalculateProjectCounters } from "@/services/projectService";
import { validateGoogleMapsEmbedInput } from "@/lib/propertyFormHelpers";

export const dynamic = "force-dynamic";

/**
 * GET /api/projects/[id]
 * Supports:
 *  - Standard project profile
 *  - ?view=structure (Returns full Tower -> Floor -> Unit tree)
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authContext = await getAuthenticatedContext(req);
    if (!authContext) {
      return errorResponse("Unauthorized", 401);
    }

    if (!hasPermission(authContext.role, "projects", "view")) {
      return errorResponse("Forbidden: You lack permission to view projects", 403);
    }

    const { id } = await params;

    const { searchParams } = new URL(req.url);
    const isStructure = searchParams.get("view") === "structure";

    const isSuperAdmin = authContext.role.slug === "super_admin";
    const orgAdminId = isSuperAdmin ? undefined : authContext.user._id;

    if (isStructure) {
      const tree = await getProjectStructureTree(id, orgAdminId);
      if (!tree) {
        return errorResponse("Project not found or unauthorized", 404);
      }
      return jsonResponse(tree);
    }

    await connectToDatabase();
    let query: any;
    if (mongoose.Types.ObjectId.isValid(id)) {
      query = { _id: new mongoose.Types.ObjectId(id) };
    } else {
      const decoded = decodeURIComponent(id).trim();
      query = {
        $or: [
          { "seo.slug": decoded.toLowerCase() },
          { projectId: { $regex: new RegExp(`^${decoded}$`, "i") } },
          { name: { $regex: new RegExp(`^${decoded.replace(/[-_]/g, "[ -_]")}$`, "i") } },
        ],
      };
    }
    if (!isSuperAdmin) {
      query.adminId = new mongoose.Types.ObjectId(authContext.user._id);
    }

    const project = await Project.findOne(query).lean();
    if (!project) {
      return errorResponse("Project not found or unauthorized", 404);
    }

    return jsonResponse({
      ...project,
      media: {
        ...(project.media || {}),
        featureImages: Array.isArray(project.media?.featureImages)
          ? project.media.featureImages
          : [],
      },
    });
  } catch (error: any) {
    console.error("GET /api/projects/[id] error:", error);
    return errorResponse(error.message || "Failed to retrieve project", 500);
  }
}

/**
 * PATCH /api/projects/[id]
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authContext = await getAuthenticatedContext(req);
    if (!authContext) {
      return errorResponse("Unauthorized", 401);
    }

    if (!hasPermission(authContext.role, "projects", "edit")) {
      return errorResponse("Forbidden: You lack permission to edit projects", 403);
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("Invalid project ID", 400);
    }

    await connectToDatabase();

    const isSuperAdmin = authContext.role.slug === "super_admin";
    const query: any = { _id: new mongoose.Types.ObjectId(id) };
    if (!isSuperAdmin) {
      query.adminId = new mongoose.Types.ObjectId(authContext.user._id);
    }

    const project = await Project.findOne(query).lean();
    if (!project) {
      return errorResponse("Project not found or unauthorized", 404);
    }

    const body = await req.json();
    const updateFields: any = {};

    if (body.name) updateFields.name = body.name.trim();
    if (body.developerName) updateFields.developerName = body.developerName.trim();
    if (body.projectType) updateFields.projectType = body.projectType;
    if (body.constructionStatus) updateFields.constructionStatus = body.constructionStatus;
    if (body.reraNumber !== undefined) updateFields.reraNumber = body.reraNumber;
    if (body.carpetArea !== undefined) updateFields.carpetArea = body.carpetArea ? Number(body.carpetArea) : undefined;
    if (typeof body.areaDescription === "string") updateFields.areaDescription = body.areaDescription.trim();
    if (body.pricingMode !== undefined) {
      updateFields.pricingMode = body.pricingMode === "per_sqft" ? "per_sqft" : "overall";
    }
    if (body.price !== undefined) {
      updateFields.price = body.price ? Number(body.price) : undefined;
    }
    if (body.pricePerUnitArea !== undefined) {
      updateFields.pricePerUnitArea = body.pricePerUnitArea
        ? Number(body.pricePerUnitArea)
        : undefined;
    }
    if (typeof body.priceNote === "string") updateFields.priceNote = body.priceNote.trim();
    if (body.amenities) updateFields.amenities = body.amenities;
    if (body.description !== undefined) updateFields.description = body.description;
    if (typeof body.aboutUs === "string") updateFields.aboutUs = body.aboutUs.trim();
    if (body.isPublishedOnWebsite !== undefined) updateFields.isPublishedOnWebsite = body.isPublishedOnWebsite;
    if (body.featuredOnWebsite !== undefined) updateFields.featuredOnWebsite = body.featuredOnWebsite;
    if (body.location) {
      const embedInput =
        body.location.googleMapsEmbedUrl !== undefined
          ? body.location.googleMapsEmbedUrl
          : project.location?.googleMapsEmbedUrl;
      const mapCheck = validateGoogleMapsEmbedInput(embedInput);
      if (!mapCheck.valid) {
        return errorResponse(
          mapCheck.error || "Invalid Google Maps Embed URL or <iframe> code",
          400,
        );
      }
      const cleanEmbedUrl = mapCheck.embedUrl;
      updateFields.location = {
        ...project.location,
        ...body.location,
        googleMapsEmbedUrl: cleanEmbedUrl || "",
      };
    }
    if (body.media) {
      const normalizedFeatureImages = Array.isArray(body.media.featureImages)
        ? body.media.featureImages
            .map((f: any) => ({
              title: String(f?.title || "").trim(),
              imageUrl: String(f?.imageUrl || "").trim(),
              showOnWebsite: f?.showOnWebsite !== false,
            }))
            .filter((f: any) => Boolean(f.title || f.imageUrl))
            .slice(0, 6)
        : project.media?.featureImages || [];
      updateFields.media = {
        ...(project.media || {}),
        ...body.media,
        coverImageShowOnWebsite:
          body.media.coverImageShowOnWebsite !== undefined
            ? body.media.coverImageShowOnWebsite !== false
            : project.media?.coverImageShowOnWebsite !== false,
        featureImages: normalizedFeatureImages,
      };
    }

    const updated = await Project.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { new: true, strict: false }
    ).lean();

    await recordAuditEvent({
      actor: {
        userId: authContext.user._id,
        name: authContext.user.name,
        email: authContext.user.email,
        roleSlug: authContext.role.slug,
        parentAdminId: project.adminId.toString(),
      },
      action: "update",
      entity: "Project",
      entityId: id,
      newValues: updateFields,
      source: "api",
    });

    return jsonResponse(updated);
  } catch (error: any) {
    console.error("PATCH /api/projects/[id] error:", error);
    return errorResponse(error.message || "Failed to update project", 500);
  }
}

/**
 * DELETE /api/projects/[id]
 * Guard: Blocks deletion if booked or sold units exist in project!
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authContext = await getAuthenticatedContext(req);
    if (!authContext) {
      return errorResponse("Unauthorized", 401);
    }

    if (!hasPermission(authContext.role, "projects", "delete")) {
      return errorResponse("Forbidden: You lack permission to delete projects", 403);
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("Invalid project ID", 400);
    }

    await connectToDatabase();

    const isSuperAdmin = authContext.role.slug === "super_admin";
    const query: any = { _id: new mongoose.Types.ObjectId(id) };
    if (!isSuperAdmin) {
      query.adminId = new mongoose.Types.ObjectId(authContext.user._id);
    }

    const project = await Project.findOne(query);
    if (!project) {
      return errorResponse("Project not found or unauthorized", 404);
    }

    // Check for booked or sold units
    const bookedSoldUnitsCount = await ProjectUnit.countDocuments({
      projectId: project._id,
      status: { $in: ["Booked", "Sold"] },
    });

    if (bookedSoldUnitsCount > 0) {
      return errorResponse(
        `Cannot delete project: ${bookedSoldUnitsCount} units are currently Booked or Sold. Reassign or cancel bookings first.`,
        400
      );
    }

    // Soft delete project (keep units intact for restore)
    await Project.updateOne(
      { _id: id },
      {
        $set: {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: authContext.user._id,
          isPublishedOnWebsite: false,
        },
      },
    );

    await recordAuditEvent({
      actor: {
        userId: authContext.user._id,
        name: authContext.user.name,
        email: authContext.user.email,
        roleSlug: authContext.role.slug,
        parentAdminId: project.adminId.toString(),
      },
      action: "delete",
      entity: "Project",
      entityId: id,
      oldValues: { projectId: project.projectId, name: project.name },
      source: "api",
    });

    return jsonResponse({ success: true, message: "Project and units deleted successfully" });
  } catch (error: any) {
    console.error("DELETE /api/projects/[id] error:", error);
    return errorResponse(error.message || "Failed to delete project", 500);
  }
}

