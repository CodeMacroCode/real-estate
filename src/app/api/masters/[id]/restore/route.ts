import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getAgencyAdminId, hasPermission, isAgencyAdminRole } from "@/policies/permissionPolicy";
import { MasterOption } from "@/models/MasterOption";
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

    if (!hasPermission(authContext.role, "master_settings", "create")) {
      return errorResponse("Forbidden: You lack permission to restore master settings", 403);
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("Invalid master option ID", 400);
    }

    const option = await MasterOption.findById(id);
    if (!option) {
      return errorResponse("Master option not found", 404);
    }

    const isSuperAdmin = authContext.role.slug === "super_admin";
    const isAdmin = isAgencyAdminRole(authContext.role.slug);
    const agencyAdminId = getAgencyAdminId(authContext.user, authContext.role.slug);
    if (!isSuperAdmin && (!isAdmin || option.adminId?.toString() !== agencyAdminId)) {
      return errorResponse("Forbidden: Cannot restore another organization's master option", 403);
    }

    option.set({ isDeleted: false, deletedAt: null, deletedBy: null, isActive: true });
    await option.save();

    await recordAuditEvent({
      actor: {
        userId: authContext.user._id,
        name: authContext.user.name,
        email: authContext.user.email,
        roleSlug: authContext.role.slug,
        parentAdminId: option.adminId?.toString(),
      },
      action: "update",
      entity: "MasterOption",
      entityId: option._id.toString(),
      newValues: { isDeleted: false, isActive: true, restored: true },
      source: "api",
    });

    return jsonResponse(option);
  } catch (error: any) {
    console.error("POST /api/masters/[id]/restore error:", error);
    return errorResponse(error.message || "Failed to restore master option", 500);
  }
}
