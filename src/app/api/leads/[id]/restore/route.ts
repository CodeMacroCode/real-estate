import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getAgencyAdminId, hasPermission, isAgencyAdminRole } from "@/policies/permissionPolicy";
import { connectToDatabase } from "@/lib/mongodb/db";
import { Lead } from "@/models/Lead";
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

    if (!hasPermission(authContext.role, "leads", "create")) {
      return errorResponse("Forbidden: You lack permission to restore leads", 403);
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("Invalid lead ID", 400);
    }

    await connectToDatabase();
    const lead = await Lead.findById(id);
    if (!lead) {
      return errorResponse("Lead not found", 404);
    }

    const isSuperAdmin = authContext.role.slug === "super_admin";
    const agencyAdminId = getAgencyAdminId(authContext.user, authContext.role.slug);
    if (
      !isSuperAdmin &&
      (!isAgencyAdminRole(authContext.role.slug)
        ? lead.adminId?.toString() !== authContext.user.parentAdminId?.toString()
        : lead.adminId?.toString() !== agencyAdminId)
    ) {
      return errorResponse("Forbidden: Cannot restore lead from another organization", 403);
    }

    lead.set({ isDeleted: false, deletedAt: null, deletedBy: null });
    await lead.save();

    await recordAuditEvent({
      actor: {
        userId: authContext.user._id.toString(),
        name: authContext.user.name,
        email: authContext.user.email,
        roleSlug: authContext.role.slug,
        parentAdminId: lead.adminId?.toString(),
      },
      action: "update",
      entity: "leads",
      entityId: id,
      newValues: { isDeleted: false, restored: true },
    });

    return jsonResponse(lead);
  } catch (error: any) {
    console.error("POST /api/leads/[id]/restore error:", error);
    return errorResponse(error.message || "Failed to restore lead", 500);
  }
}
