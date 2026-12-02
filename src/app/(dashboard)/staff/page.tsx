import React from 'react';
import { redirect } from 'next/navigation';
import { getServerAuthContext } from '@/lib/auth/session';
import { hasPermission, isAgencyAdminRole, getAgencyAdminId } from '@/policies/permissionPolicy';
import { listUsers } from '@/services/userService';
import { listRoles } from '@/services/roleService';
import { User } from '@/models/User';
import { logSsrData } from '@/lib/ssrLogger';
import { StaffClient } from './StaffClient';

export const dynamic = 'force-dynamic';

export default async function StaffPage() {
  const authContext = await getServerAuthContext();
  if (!authContext) {
    redirect('/login');
  }

  const roleSlug = authContext.role?.slug || '';
  const isSuperAdmin = roleSlug === 'super_admin';
  const isAdmin = isAgencyAdminRole(roleSlug);

  if (!isSuperAdmin && !isAdmin) {
    redirect('/dashboard');
  }

  if (!hasPermission(authContext.role, 'staff_users', 'view')) {
    redirect('/dashboard');
  }

  // Pre-fetch staff, roles, and admins on the server
  const [staffResult, rolesResult, adminsResult] = await Promise.all([
    listUsers({
      page: 1,
      limit: 10,
      userType: 'staff',
      parentAdminId: isAdmin ? getAgencyAdminId(authContext.user, roleSlug) : undefined,
      createdBy: roleSlug === 'sub_admin' ? authContext.user._id : undefined,
      includePlainPassword: true,
    }),
    listRoles(),
    isSuperAdmin ? listUsers({ userType: 'admin', limit: 100 }) : Promise.resolve(null),
  ]);

  const initialStaff = JSON.parse(JSON.stringify(staffResult.users));
  const initialRoles = JSON.parse(JSON.stringify(rolesResult));
  const initialAdmins = adminsResult ? JSON.parse(JSON.stringify(adminsResult.users)) : [];

  logSsrData('/staff', {
    staff: initialStaff,
    admins: initialAdmins,
    pagination: staffResult.pagination,
  });

  let allowedSubRoles: string[] = authContext.user.allowedSubRoles || [];
  if (
    roleSlug === 'sub_admin' &&
    authContext.user.parentAdminId &&
    allowedSubRoles.length === 0
  ) {
    const parentAdmin = await User.findById(authContext.user.parentAdminId)
      .select('allowedSubRoles')
      .lean();
    allowedSubRoles = ((parentAdmin as any)?.allowedSubRoles || []).filter(
      (s: string) => s !== 'sub_admin',
    );
  }

  return (
    <StaffClient
      initialStaff={initialStaff}
      initialRoles={initialRoles}
      initialAdmins={initialAdmins}
      initialTotalPages={staffResult.pagination.totalPages}
      initialTotalCount={staffResult.pagination.total}
      currentUserRoleSlug={roleSlug}
      currentUserAllowedSubRoles={allowedSubRoles}
    />
  );
}
