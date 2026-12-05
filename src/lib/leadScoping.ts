import mongoose from "mongoose";
import { isAgencyAdminRole } from "@/policies/permissionPolicy";

export interface LeadScopeInput {
  userId: string;
  roleSlug: string;
  parentAdminId?: string | null;
  adminFilter?: string;
  staffFilter?: string;
}

/**
 * Builds the strict MongoDB filter for lead visibility:
 * - super_admin: all orgs (optional adminFilter)
 * - admin / sub_admin: all leads in their org (own + all staff)
 * - any staff member: ONLY leads assigned to them OR created by them
 */
export function buildLeadScopeFilter(
  input: LeadScopeInput,
): { ok: true; query: Record<string, any> } | { ok: false } {
  const { userId, roleSlug, parentAdminId, adminFilter, staffFilter } = input;
  const isSuperAdmin = roleSlug === "super_admin";
  const isAdmin = roleSlug === "admin";
  const isSubAdmin = roleSlug === "sub_admin";
  const query: Record<string, any> = {};

  if (isSuperAdmin) {
    if (adminFilter && mongoose.Types.ObjectId.isValid(adminFilter)) {
      query.adminId = new mongoose.Types.ObjectId(adminFilter);
    }
  } else if (isAdmin) {
    if (!mongoose.Types.ObjectId.isValid(userId)) return { ok: false };
    query.adminId = new mongoose.Types.ObjectId(userId);
  } else if (isSubAdmin) {
    if (!parentAdminId || !mongoose.Types.ObjectId.isValid(parentAdminId)) {
      return { ok: false };
    }
    query.adminId = new mongoose.Types.ObjectId(parentAdminId);
  } else {
    // Staff member: strictly isolated to own created leads or leads assigned to them
    if (
      !parentAdminId ||
      !mongoose.Types.ObjectId.isValid(parentAdminId) ||
      !mongoose.Types.ObjectId.isValid(userId)
    ) {
      return { ok: false };
    }
    const staffObjectId = new mongoose.Types.ObjectId(userId);
    query.adminId = new mongoose.Types.ObjectId(parentAdminId);
    query.$or = [
      { assignedSubRoleId: staffObjectId },
      { createdById: staffObjectId },
    ];
  }

  // Optional staff filter (for SuperAdmin, Admin, SubAdmin)
  if ((isSuperAdmin || isAgencyAdminRole(roleSlug)) && staffFilter) {
    if (staffFilter === "unassigned") {
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { assignedSubRoleId: null },
          { assignedSubRoleId: { $exists: false } },
        ],
      });
    } else if (mongoose.Types.ObjectId.isValid(staffFilter)) {
      const targetStaffId = new mongoose.Types.ObjectId(staffFilter);
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { assignedSubRoleId: targetStaffId },
          { createdById: targetStaffId },
        ],
      });
    }
  }

  return { ok: true, query };
}

/**
 * Checks whether a user can access/modify a specific lead document.
 */
export function canUserAccessLead(params: {
  userId: string;
  roleSlug: string;
  parentAdminId?: string | null;
  leadAdminId: string;
  leadAssignedSubRoleId?: string | null;
  leadCreatedById?: string | null;
}): boolean {
  const {
    userId,
    roleSlug,
    parentAdminId,
    leadAdminId,
    leadAssignedSubRoleId,
    leadCreatedById,
  } = params;

  if (roleSlug === "super_admin") return true;
  if (roleSlug === "admin") return leadAdminId === userId;
  if (roleSlug === "sub_admin") {
    return Boolean(parentAdminId && parentAdminId === leadAdminId);
  }

  // Staff member: must belong to same org AND be assigned to or creator of this lead
  if (!parentAdminId || parentAdminId !== leadAdminId) {
    return false;
  }
  return leadAssignedSubRoleId === userId || leadCreatedById === userId;
}

/**
 * Only SuperAdmin, Admin, and SubAdmin can assign leads to staff/executives.
 */
export function canUserAssignLead(roleSlug?: string | null): boolean {
  return roleSlug === "super_admin" || isAgencyAdminRole(roleSlug);
}
