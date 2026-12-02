import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getAgencyAdminId, hasPermission, isAgencyAdminRole } from "@/policies/permissionPolicy";
import { connectToDatabase } from "@/lib/mongodb/db";
import { Appointment } from "@/models/Appointment";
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

    if (
      !hasPermission(authContext.role, "site_visits", "create") &&
      !hasPermission(authContext.role, "follow_ups", "create")
    ) {
      return errorResponse("Forbidden: You lack permission to restore appointments", 403);
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("Invalid appointment ID", 400);
    }

    await connectToDatabase();
    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return errorResponse("Appointment not found", 404);
    }

    const isSuperAdmin = authContext.role.slug === "super_admin";
    const agencyAdminId = getAgencyAdminId(authContext.user, authContext.role.slug);
    if (
      !isSuperAdmin &&
      (!isAgencyAdminRole(authContext.role.slug)
        ? appointment.adminId?.toString() !== authContext.user.parentAdminId?.toString()
        : appointment.adminId?.toString() !== agencyAdminId)
    ) {
      return errorResponse("Forbidden: Cannot restore appointment from another organization", 403);
    }

    appointment.set({ isDeleted: false, deletedAt: null, deletedBy: null });
    await appointment.save();

    if (appointment.leadId) {
      await Lead.findByIdAndUpdate(appointment.leadId, {
        appointmentScheduled: true,
        appointmentId: appointment._id,
      });
    }

    await recordAuditEvent({
      actor: {
        userId: authContext.user._id.toString(),
        name: authContext.user.name,
        email: authContext.user.email,
        roleSlug: authContext.role.slug,
        parentAdminId: appointment.adminId?.toString(),
      },
      action: "update",
      entity: "appointments",
      entityId: id,
      newValues: { isDeleted: false, restored: true },
    });

    return jsonResponse(appointment);
  } catch (error: any) {
    console.error("POST /api/appointments/[id]/restore error:", error);
    return errorResponse(error.message || "Failed to restore appointment", 500);
  }
}
