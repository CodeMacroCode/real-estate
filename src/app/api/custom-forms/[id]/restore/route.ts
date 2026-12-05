import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/policies/permissionPolicy";
import { connectToDatabase } from "@/lib/mongodb/db";
import { CustomForm } from "@/models/CustomForm";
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

    if (authContext.role?.slug !== "super_admin" || !hasPermission(authContext.role, "campaigns_lead_sources", "create")) {
      return errorResponse("Forbidden: Only Super Admin can restore dynamic forms", 403);
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("Invalid form ID", 400);
    }

    await connectToDatabase();
    const form = await CustomForm.findById(id);
    if (!form) {
      return errorResponse("Form not found", 404);
    }

    form.set({ isDeleted: false, deletedAt: null, deletedBy: null, isActive: true });
    await form.save();

    await recordAuditEvent({
      actor: {
        userId: authContext.user._id.toString(),
        name: authContext.user.name,
        email: authContext.user.email,
        roleSlug: authContext.role.slug,
      },
      action: "update",
      entity: "custom_forms",
      entityId: id,
      newValues: { isDeleted: false, isActive: true, restored: true },
    });

    return jsonResponse(form);
  } catch (error: any) {
    console.error("POST /api/custom-forms/[id]/restore error:", error);
    return errorResponse(error.message || "Failed to restore form", 500);
  }
}
