import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getAgencyAdminId, hasPermission, isAgencyAdminRole } from "@/policies/permissionPolicy";
import { connectToDatabase } from "@/lib/mongodb/db";
import { ClientConfirmation } from "@/models/ClientConfirmation";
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

    if (!hasPermission(authContext.role, "bookings_transactions", "create")) {
      return errorResponse("Forbidden: You lack permission to restore client confirmations", 403);
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("Invalid confirmation ID", 400);
    }

    await connectToDatabase();
    const confirmation = await ClientConfirmation.findById(id);
    if (!confirmation) {
      return errorResponse("Confirmation not found", 404);
    }

    const isSuperAdmin = authContext.role.slug === "super_admin";
    const agencyAdminId = getAgencyAdminId(authContext.user, authContext.role.slug);
    if (
      !isSuperAdmin &&
      (!isAgencyAdminRole(authContext.role.slug)
        ? confirmation.adminId?.toString() !== authContext.user.parentAdminId?.toString()
        : confirmation.adminId?.toString() !== agencyAdminId)
    ) {
      return errorResponse("Forbidden: Cannot restore confirmation from another organization", 403);
    }

    confirmation.set({ isDeleted: false, deletedAt: null, deletedBy: null });
    await confirmation.save();

    await recordAuditEvent({
      actor: {
        userId: authContext.user._id.toString(),
        name: authContext.user.name,
        email: authContext.user.email,
        roleSlug: authContext.role.slug,
        parentAdminId: confirmation.adminId?.toString(),
      },
      action: "update",
      entity: "client_confirmations",
      entityId: id,
      newValues: { isDeleted: false, restored: true },
    });

    return jsonResponse(confirmation);
  } catch (error: any) {
    console.error("POST /api/client-confirmations/[id]/restore error:", error);
    return errorResponse(error.message || "Failed to restore client confirmation", 500);
  }
}
