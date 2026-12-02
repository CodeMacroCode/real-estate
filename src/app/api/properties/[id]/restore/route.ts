import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getAgencyAdminId, hasPermission, isAgencyAdminRole } from "@/policies/permissionPolicy";
import { connectToDatabase } from "@/lib/mongodb/db";
import { Property } from "@/models/Property";
import { Owner } from "@/models/Owner";
import { jsonResponse, errorResponse } from "@/lib/apiResponse";
import { recordAuditEvent } from "@/services/auditService";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const authContext = await getAuthenticatedContext(req);
    if (!authContext) {
      return errorResponse("Unauthorized", 401);
    }

    if (!hasPermission(authContext.role, "properties", "create")) {
      return errorResponse("Forbidden: You lack permission to restore properties", 403);
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("Invalid property ID", 400);
    }

    await connectToDatabase();
    const property = await Property.findById(id);
    if (!property) {
      return errorResponse("Property not found", 404);
    }

    const isSuperAdmin = authContext.role.slug === "super_admin";
    const agencyAdminId = getAgencyAdminId(authContext.user, authContext.role.slug);
    if (
      !isSuperAdmin &&
      (!isAgencyAdminRole(authContext.role.slug)
        ? property.adminId?.toString() !== authContext.user.parentAdminId?.toString()
        : property.adminId?.toString() !== agencyAdminId)
    ) {
      return errorResponse("Forbidden: Cannot restore property from another organization", 403);
    }

    property.set({ isDeleted: false, deletedAt: null, deletedBy: null });
    await property.save();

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
      action: "update",
      entity: "Property",
      entityId: id,
      newValues: { isDeleted: false, restored: true },
      source: "api",
    });

    return jsonResponse(property);
  } catch (error: any) {
    console.error("POST /api/properties/[id]/restore error:", error);
    return errorResponse(error.message || "Failed to restore property", 500);
  }
}
