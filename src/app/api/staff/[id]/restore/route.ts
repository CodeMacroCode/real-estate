import { NextRequest } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getAgencyAdminId, hasPermission, isAgencyAdminRole } from "@/policies/permissionPolicy";
import { restoreUser } from "@/services/userService";
import { jsonResponse, errorResponse } from "@/lib/apiResponse";
import { User } from "@/models/User";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const authContext = await getAuthenticatedContext(req);
    if (!authContext) {
      return errorResponse("Unauthorized", 401);
    }

    if (!hasPermission(authContext.role, "staff_users", "create")) {
      return errorResponse("Forbidden: You lack permission to restore staff members", 403);
    }

    const existingStaff = await User.findById(id).populate("roleId");
    if (!existingStaff) {
      return errorResponse("Staff member not found", 404);
    }

    const targetRoleSlug = (existingStaff.roleId as any)?.slug;
    if (targetRoleSlug === "super_admin" || targetRoleSlug === "admin") {
      return errorResponse("Forbidden: Target is not a staff member", 403);
    }

    const isAdmin = isAgencyAdminRole(authContext.role.slug);
    const agencyAdminId = getAgencyAdminId(authContext.user, authContext.role.slug);
    if (
      isAdmin &&
      (existingStaff.parentAdminId?.toString() !== agencyAdminId ||
        (authContext.role.slug === "sub_admin" &&
          existingStaff.createdBy?.toString() !== authContext.user._id.toString()))
    ) {
      return errorResponse("Forbidden: You can only restore staff within your directory", 403);
    }

    const restored = await restoreUser(id, {
      userId: authContext.user._id,
      employeeId: authContext.user.employeeId,
      name: authContext.user.name,
      email: authContext.user.email,
      roleSlug: authContext.role.slug,
    });

    return jsonResponse(restored);
  } catch (error: any) {
    console.error("POST /api/staff/[id]/restore error:", error);
    return errorResponse(error.message || "Failed to restore staff member", 400);
  }
}
