import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getAgencyAdminId, hasPermission, isAgencyAdminRole } from "@/policies/permissionPolicy";
import { connectToDatabase } from "@/lib/mongodb/db";
import { Client } from "@/models/Client";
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

    if (!hasPermission(authContext.role, "clients", "create")) {
      return errorResponse("Forbidden: You lack permission to restore clients", 403);
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("Invalid client ID", 400);
    }

    await connectToDatabase();
    const client = await Client.findById(id);
    if (!client) {
      return errorResponse("Client not found", 404);
    }

    const isSuperAdmin = authContext.role.slug === "super_admin";
    const agencyAdminId = getAgencyAdminId(authContext.user, authContext.role.slug);
    if (
      !isSuperAdmin &&
      (!isAgencyAdminRole(authContext.role.slug)
        ? client.adminId?.toString() !== authContext.user.parentAdminId?.toString()
        : client.adminId?.toString() !== agencyAdminId)
    ) {
      return errorResponse("Forbidden: Cannot restore client from another organization", 403);
    }

    client.set({ isDeleted: false, deletedAt: null, deletedBy: null });
    await client.save();

    await recordAuditEvent({
      actor: {
        userId: authContext.user._id.toString(),
        name: authContext.user.name,
        email: authContext.user.email,
        roleSlug: authContext.role.slug,
        parentAdminId: client.adminId?.toString(),
      },
      action: "update",
      entity: "clients",
      entityId: client._id.toString(),
      newValues: { isDeleted: false, restored: true },
    });

    return jsonResponse(client);
  } catch (error: any) {
    console.error("POST /api/clients/[id]/restore error:", error);
    return errorResponse(error.message || "Failed to restore client", 500);
  }
}
