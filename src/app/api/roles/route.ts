import { NextRequest } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getAgencyAdminId, hasPermission, isAgencyAdminRole } from "@/policies/permissionPolicy";
import { listRoles } from "@/services/roleService";
import { User } from "@/models/User";
import { jsonResponse, errorResponse } from "@/lib/apiResponse";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const authContext = await getAuthenticatedContext(req);
    if (!authContext) {
      return errorResponse("Unauthorized", 401);
    }

    const canViewSettings = hasPermission(
      authContext.role,
      "master_settings",
      "view",
    );
    const canViewUsers = hasPermission(authContext.role, "staff_users", "view");

    if (!canViewSettings && !canViewUsers) {
      return errorResponse("Forbidden: You lack permission to view roles", 403);
    }

    const roles = await listRoles();
    const isSuperAdmin = authContext.role.slug === "super_admin";
    const isAdmin = isAgencyAdminRole(authContext.role.slug);

    // If Admin/Sub Admin, only show their allowedSubRoles in role lists
    let filteredRoles = roles;
    if (!isSuperAdmin) {
      // Exclude super_admin
      filteredRoles = filteredRoles.filter((r) => r.slug !== "super_admin");
    }
    if (isAdmin) {
      let allowed: string[] = authContext.user.allowedSubRoles || [];
      if (
        authContext.role.slug === "sub_admin" &&
        authContext.user.parentAdminId &&
        allowed.length === 0
      ) {
        const parentAdmin = await User.findById(
          getAgencyAdminId(authContext.user, authContext.role.slug),
        )
          .select("allowedSubRoles")
          .lean();
        allowed = ((parentAdmin as any)?.allowedSubRoles || []).filter(
          (s: string) => s !== "sub_admin",
        );
      }
      filteredRoles = filteredRoles.filter(
        (r) => allowed.includes(r.slug) || r.slug === "admin",
      );
    }

    return jsonResponse(filteredRoles);
  } catch (error: any) {
    console.error("GET /api/roles error:", error);
    return errorResponse(error.message || "Failed to retrieve roles", 500);
  }
}
