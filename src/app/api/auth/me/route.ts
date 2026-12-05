import { NextRequest } from 'next/server';
import { getAuthenticatedContext } from '@/lib/auth/session';
import { jsonResponse, errorResponse } from '@/lib/apiResponse';
import { User } from '@/models/User';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const authContext = await getAuthenticatedContext(req);

    if (!authContext) {
      return errorResponse('Unauthorized. Please log in.', 401);
    }

    const { user, role } = authContext;

    let resolvedUser = user;
    if (
      role.slug === 'sub_admin' &&
      user.parentAdminId &&
      (!user.allowedSubRoles || user.allowedSubRoles.length === 0)
    ) {
      const parentAdmin = await User.findById(user.parentAdminId)
        .select('allowedSubRoles')
        .lean();
      const parentAllowed = ((parentAdmin as any)?.allowedSubRoles || []).filter(
        (s: string) => s !== 'sub_admin',
      );
      resolvedUser = { ...user, allowedSubRoles: parentAllowed };
    }

    return jsonResponse({
      user: resolvedUser,
      role: {
        _id: role._id,
        name: role.name,
        slug: role.slug,
        description: role.description,
        isSystem: role.isSystem,
        leadVisibilityScope: role.leadVisibilityScope,
        permissions: role.permissions,
      },
    });
  } catch (error: any) {
    console.error('Auth /me error:', error);
    return errorResponse(error.message || 'Failed to verify session', 500);
  }
}
