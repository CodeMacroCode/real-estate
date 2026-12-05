import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getAgencyAdminId, hasPermission, isAgencyAdminRole } from "@/policies/permissionPolicy";
import { connectToDatabase } from "@/lib/mongodb/db";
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

    if (!hasPermission(authContext.role, "owners", "create")) {
      return errorResponse("Forbidden: You lack permission to restore owners", 403);
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("Invalid owner ID", 400);
    }

    await connectToDatabase();
    const owner = await Owner.findById(id);
    if (!owner) {
      return errorResponse("Owner not found", 404);
    }

    const isSuperAdmin = authContext.role.slug === "super_admin";
    const agencyAdminId = getAgencyAdminId(authContext.user, authContext.role.slug);
    if (
      !isSuperAdmin &&
      (!isAgencyAdminRole(authContext.role.slug)
        ? owner.adminId?.toString() !== authContext.user.parentAdminId?.toString()
        : owner.adminId?.toString() !== agencyAdminId)
    ) {
      return errorResponse("Forbidden: Cannot restore owner from another organization", 403);
    }

    owner.set({ isDeleted: false, deletedAt: null, deletedBy: null });
    await owner.save();

    await recordAuditEvent({
      actor: {
        userId: authContext.user._id,
        name: authContext.user.name,
        email: authContext.user.email,
        roleSlug: authContext.role.slug,
        parentAdminId: owner.adminId.toString(),
      },
      action: "update",
      entity: "Owner",
      entityId: owner._id.toString(),
      newValues: { isDeleted: false, restored: true },
      source: "api",
    });

    return jsonResponse(owner);
  } catch (error: any) {
    console.error("POST /api/owners/[id]/restore error:", error);
    return errorResponse(error.message || "Failed to restore owner", 500);
  }
}
