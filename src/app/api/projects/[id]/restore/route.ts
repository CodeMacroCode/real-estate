import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getAgencyAdminId, hasPermission, isAgencyAdminRole } from "@/policies/permissionPolicy";
import { connectToDatabase } from "@/lib/mongodb/db";
import { Project } from "@/models/Project";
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

    if (!hasPermission(authContext.role, "projects", "create")) {
      return errorResponse("Forbidden: You lack permission to restore projects", 403);
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("Invalid project ID", 400);
    }

    await connectToDatabase();
    const project = await Project.findById(id);
    if (!project) {
      return errorResponse("Project not found", 404);
    }

    const isSuperAdmin = authContext.role.slug === "super_admin";
    const agencyAdminId = getAgencyAdminId(authContext.user, authContext.role.slug);
    if (
      !isSuperAdmin &&
      (!isAgencyAdminRole(authContext.role.slug)
        ? project.adminId?.toString() !== authContext.user.parentAdminId?.toString()
        : project.adminId?.toString() !== agencyAdminId)
    ) {
      return errorResponse("Forbidden: Cannot restore project from another organization", 403);
    }

    project.set({ isDeleted: false, deletedAt: null, deletedBy: null });
    await project.save();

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
      newValues: { isDeleted: false, restored: true },
      source: "api",
    });

    return jsonResponse(project);
  } catch (error: any) {
    console.error("POST /api/projects/[id]/restore error:", error);
    return errorResponse(error.message || "Failed to restore project", 500);
  }
}
