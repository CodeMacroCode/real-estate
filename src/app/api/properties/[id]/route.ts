import { NextRequest } from "next/server";
import mongoose from "mongoose";
import {
  AuthenticatedContext,
  getAuthenticatedContext,
} from "@/lib/auth/session";
import { hasPermission } from "@/policies/permissionPolicy";
import { connectToDatabase } from "@/lib/mongodb/db";
import { Property } from "@/models/Property";
import { Owner } from "@/models/Owner";
import { Booking } from "@/models/Booking";
import { User } from "@/models/User";
import { jsonResponse, errorResponse } from "@/lib/apiResponse";
import { recordAuditEvent } from "@/services/auditService";
import { shouldAutoUnpublishStatus, calculateInvestmentRoi } from "@/services/propertyService";
import {
  shouldHideResidentialSpecsSection,
  validateGoogleMapsEmbedInput,
} from "@/lib/propertyFormHelpers";

export const dynamic = "force-dynamic";

function toPlainObject(value: unknown): Record<string, any> {
  if (!value || typeof value !== "object") return {};
  return typeof (value as any).toObject === "function"
    ? (value as any).toObject()
    : { ...(value as Record<string, any>) };
}

/**
 * Scope single-property access to the caller's organization admin (or creator
 * fallback if a sub-role user has no parentAdminId).
 */
async function buildPropertyAccessQuery(
  id: string,
  authContext: AuthenticatedContext,
): Promise<Record<string, any>> {
  const query: Record<string, any> = {
    _id: new mongoose.Types.ObjectId(id),
  };

  const roleSlug = authContext.role?.slug || "";
  if (roleSlug === "super_admin") {
    return query;
  }

  if (roleSlug === "admin") {
    query.adminId = new mongoose.Types.ObjectId(authContext.user._id);
    return query;
  }

  let parentAdminId: unknown = authContext.user.parentAdminId;
  if (!parentAdminId) {
    const currentUser = await User.findById(authContext.user._id)
      .select("parentAdminId")
      .lean();
    parentAdminId = currentUser?.parentAdminId;
  }

  if (parentAdminId) {
    const rawParentId =
      typeof parentAdminId === "object" && "_id" in (parentAdminId as any)
        ? (parentAdminId as any)._id
        : parentAdminId;
    query.adminId = new mongoose.Types.ObjectId(String(rawParentId));
  } else {
    query.createdById = new mongoose.Types.ObjectId(authContext.user._id);
  }

  return query;
}

/**
 * GET /api/properties/[id]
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

    if (!hasPermission(authContext.role, "properties", "view")) {
      return errorResponse("Forbidden: You lack permission to view properties", 403);
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("Invalid property ID", 400);
    }

    await connectToDatabase();
    const query = await buildPropertyAccessQuery(id, authContext);

    const property = await Property.findOne(query)
      .populate("ownerId", "name mobile email ownershipType panGstNumber")
      .populate("projectId", "name developerName reraNumber")
      .populate("unitId", "towerName floorNumber unitNumber price status")
      .lean();

    if (!property) {
      return errorResponse("Property not found or unauthorized", 404);
    }

    // Retrieve active booking/client track record if property is Hold, Booked, Sold, Rented, Leased
    const activeBooking = await Booking.findOne({
      propertyId: property._id,
      bookingStatus: { $ne: "Cancelled" },
    })
      .populate("clientId", "clientName phone email address companyName status")
      .populate("createdById", "name email")
      .sort({ updatedAt: -1 })
      .lean();

    return jsonResponse({
      ...property,
      booking: activeBooking || null,
    });
  } catch (error: any) {
    console.error("GET /api/properties/[id] error:", error);
    return errorResponse(error.message || "Failed to retrieve property", 500);
  }
}

/**
 * PATCH /api/properties/[id]
 * Includes Automatic Website Unpublishing on status transitions to Sold, Rented, Leased, etc.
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

    if (!hasPermission(authContext.role, "properties", "edit")) {
      return errorResponse("Forbidden: You lack permission to edit properties", 403);
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("Invalid property ID", 400);
    }

    await connectToDatabase();
    const query = await buildPropertyAccessQuery(id, authContext);

    const property = await Property.findOne(query);
    if (!property) {
      return errorResponse("Property not found or unauthorized", 404);
    }

    const body = await req.json();
    const updateFields: any = {};

    if (body.title) updateFields.title = body.title.trim();
    if (typeof body.aboutUs === "string") updateFields.aboutUs = body.aboutUs.trim();
    if (body.propertyCategory) updateFields.propertyCategory = body.propertyCategory;
    if (body.propertyType) updateFields.propertyType = body.propertyType;
    if (body.transactionType) updateFields.transactionType = body.transactionType;
    if (body.ownerId && mongoose.Types.ObjectId.isValid(body.ownerId)) {
      updateFields.ownerId = new mongoose.Types.ObjectId(body.ownerId);
    }
    if (body.pricing) {
      updateFields.pricing = {
        ...toPlainObject(property.pricing),
        ...body.pricing,
      };
    }
    if (body.areaDetails) {
      updateFields.areaDetails = {
        ...toPlainObject(property.areaDetails),
        ...body.areaDetails,
      };
    }
    if (body.location) {
      const existingLoc = toPlainObject(property.location);
      const embedInput = body.location.googleMapsEmbedUrl !== undefined
        ? body.location.googleMapsEmbedUrl
        : existingLoc.googleMapsEmbedUrl;

      const mapCheck = validateGoogleMapsEmbedInput(embedInput);
      if (!mapCheck.valid) {
        return errorResponse(
          mapCheck.error || "Invalid Google Maps Embed URL or <iframe> code",
          400,
        );
      }
      const cleanEmbedUrl = mapCheck.embedUrl;

      updateFields.location = {
        ...existingLoc,
        ...body.location,
        address: (body.location.address !== undefined ? body.location.address : existingLoc.address)?.trim() || "",
        city: (body.location.city !== undefined ? body.location.city : existingLoc.city)?.trim() || "",
        googleMapsEmbedUrl: cleanEmbedUrl,
      };
    }
    const effectivePropertyType = body.propertyType || property.propertyType;
    const hideResidentialSpecs = shouldHideResidentialSpecsSection(effectivePropertyType);
    const unsetFields: Record<string, string> = {};

    if (hideResidentialSpecs) {
      updateFields.amenities = [];
      unsetFields.residentialSpecs = "";
    } else {
      if (body.amenities) updateFields.amenities = body.amenities;
      if (body.residentialSpecs) {
        const mergedSpecs = {
          ...toPlainObject(property.residentialSpecs),
          ...body.residentialSpecs,
        };
        if (mergedSpecs.furnishing) {
          const f = mergedSpecs.furnishing.trim();
          if (/^fully[\s-_]?furnished$/i.test(f)) mergedSpecs.furnishing = "Fully-Furnished";
          else if (/^semi[\s-_]?furnished$/i.test(f)) mergedSpecs.furnishing = "Semi-Furnished";
          else if (/^unfurnished$/i.test(f)) mergedSpecs.furnishing = "Unfurnished";
        }
        updateFields.residentialSpecs = mergedSpecs;
      }
    }
    if (body.media) {
      updateFields.media = {
        ...toPlainObject(property.media),
        ...body.media,
      };
    }

    // Status transition & Automatic Unpublishing rule
    if (body.status && body.status !== property.status) {
      updateFields.status = body.status;

      // Check if new status triggers unpublish
      const unpublishNeeded = await shouldAutoUnpublishStatus(body.status);
      if (unpublishNeeded && property.publishing?.publishOnWebsite) {
        updateFields["publishing.publishOnWebsite"] = false;
        updateFields["publishing.unpublishReason"] = `Automatic unpublish triggered by status '${body.status}'`;
      }
    }

    // Manual publishing toggle
    if (body.publishing) {
      if (body.publishing.publishOnWebsite !== undefined) {
        updateFields["publishing.publishOnWebsite"] = body.publishing.publishOnWebsite;
      }
      if (body.publishing.featuredProperty !== undefined) {
        updateFields["publishing.featuredProperty"] = body.publishing.featuredProperty;
      }
    }

    // Pre-Leased Investment ROI update
    if (body.investmentSpecs || body.pricing?.price || body.pricing?.monthlyRent) {
      const price = body.pricing?.price || property.pricing?.price || 0;
      const rent = body.pricing?.monthlyRent || property.pricing?.monthlyRent || 0;
      const calculated = calculateInvestmentRoi(rent, price);
      updateFields.investmentSpecs = {
        ...toPlainObject(property.investmentSpecs),
        ...(body.investmentSpecs || {}),
        currentMonthlyRent: rent,
        expectedAnnualRent: calculated.expectedAnnualRent,
        grossYieldPercent: calculated.grossYieldPercent,
      };
    }

    const updateOperation: Record<string, any> = { $set: updateFields };
    if (Object.keys(unsetFields).length > 0) {
      updateOperation.$unset = unsetFields;
    }

    const updated = await Property.findByIdAndUpdate(
      id,
      updateOperation,
      { new: true }
    );

    await recordAuditEvent({
      actor: {
        userId: authContext.user._id,
        name: authContext.user.name,
        email: authContext.user.email,
        roleSlug: authContext.role.slug,
        parentAdminId: property.adminId.toString(),
      },
      action: "update",
      entity: "Property",
      entityId: id,
      newValues: updateFields,
      source: "api",
    });

    return jsonResponse(updated);
  } catch (error: any) {
    console.error("PATCH /api/properties/[id] error:", error);
    return errorResponse(error.message || "Failed to update property", 500);
  }
}

/**
 * DELETE /api/properties/[id]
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

    if (!hasPermission(authContext.role, "properties", "delete")) {
      return errorResponse("Forbidden: You lack permission to delete properties", 403);
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("Invalid property ID", 400);
    }

    await connectToDatabase();
    const query = await buildPropertyAccessQuery(id, authContext);

    const property = await Property.findOne(query);
    if (!property) {
      return errorResponse("Property not found or unauthorized", 404);
    }

    await Property.updateOne(
      { _id: id },
      {
        $set: {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: authContext.user._id,
          "publishing.publishOnWebsite": false,
        },
      },
    );

    // Update Owner property count
    if (property.ownerId) {
      const count = await Property.countDocuments({
        ownerId: property.ownerId,
        isDeleted: { $ne: true },
      });
      await Owner.findByIdAndUpdate(property.ownerId, { totalPropertiesOwned: count });
    }

    await recordAuditEvent({
      actor: {
        userId: authContext.user._id,
        name: authContext.user.name,
        email: authContext.user.email,
        roleSlug: authContext.role.slug,
        parentAdminId: property.adminId.toString(),
      },
      action: "delete",
      entity: "Property",
      entityId: id,
      oldValues: { propertyId: property.propertyId, title: property.title },
      source: "api",
    });

    return jsonResponse({ success: true, message: "Property deleted successfully" });
  } catch (error: any) {
    console.error("DELETE /api/properties/[id] error:", error);
    return errorResponse(error.message || "Failed to delete property", 500);
  }
}

