import { NextRequest } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { hasPermission } from "@/policies/permissionPolicy";
import { restoreUser } from "@/services/userService";
import { jsonResponse, errorResponse } from "@/lib/apiResponse";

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

    if (authContext.role.slug !== "super_admin" || !hasPermission(authContext.role, "staff_users", "create")) {
      return errorResponse("Forbidden: Only Super Admin can restore admin accounts", 403);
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
    console.error("POST /api/users/[id]/restore error:", error);
    return errorResponse(error.message || "Failed to restore user", 400);
  }
}
