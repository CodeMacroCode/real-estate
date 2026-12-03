import { describe, expect, it } from "vitest";
import mongoose from "mongoose";
import {
  buildLeadScopeFilter,
  canUserAccessLead,
  canUserAssignLead,
} from "@/lib/leadScoping";

describe("leadScoping", () => {
  const adminId = new mongoose.Types.ObjectId().toString();
  const subAdminId = new mongoose.Types.ObjectId().toString();
  const staffAId = new mongoose.Types.ObjectId().toString();
  const staffBId = new mongoose.Types.ObjectId().toString();

  it("allows admin and sub_admin to view all org leads and filter by staff", () => {
    const adminScope = buildLeadScopeFilter({
      userId: adminId,
      roleSlug: "admin",
      staffFilter: staffAId,
    });
    expect(adminScope.ok).toBe(true);
    if (adminScope.ok) {
      expect(String(adminScope.query.adminId)).toBe(adminId);
      expect(adminScope.query.$and).toHaveLength(1);
    }

    const subAdminScope = buildLeadScopeFilter({
      userId: subAdminId,
      roleSlug: "sub_admin",
      parentAdminId: adminId,
      staffFilter: "unassigned",
    });
    expect(subAdminScope.ok).toBe(true);
    if (subAdminScope.ok) {
      expect(String(subAdminScope.query.adminId)).toBe(adminId);
      expect(subAdminScope.query.$and).toHaveLength(1);
    }
  });

  it("restricts any staff role (sales_executive, sales_manager, custom) to assigned or created leads", () => {
    for (const roleSlug of ["sales_executive", "sales_manager", "telecaller"]) {
      const scope = buildLeadScopeFilter({
        userId: staffAId,
        roleSlug,
        parentAdminId: adminId,
      });
      expect(scope.ok).toBe(true);
      if (scope.ok) {
        expect(String(scope.query.adminId)).toBe(adminId);
        expect(scope.query.$or).toEqual([
          { assignedSubRoleId: new mongoose.Types.ObjectId(staffAId) },
          { createdById: new mongoose.Types.ObjectId(staffAId) },
        ]);
      }
    }
  });

  it("denies staff access to admin-created unassigned leads until assigned to them", () => {
    expect(
      canUserAccessLead({
        userId: staffAId,
        roleSlug: "sales_manager",
        parentAdminId: adminId,
        leadAdminId: adminId,
        leadAssignedSubRoleId: null,
        leadCreatedById: adminId,
      }),
    ).toBe(false);

    expect(
      canUserAccessLead({
        userId: staffAId,
        roleSlug: "sales_manager",
        parentAdminId: adminId,
        leadAdminId: adminId,
        leadAssignedSubRoleId: staffBId,
        leadCreatedById: adminId,
      }),
    ).toBe(false);

    expect(
      canUserAccessLead({
        userId: staffAId,
        roleSlug: "sales_manager",
        parentAdminId: adminId,
        leadAdminId: adminId,
        leadAssignedSubRoleId: staffAId,
        leadCreatedById: adminId,
      }),
    ).toBe(true);
  });

  it("allows lead assignment only for super_admin, admin, and sub_admin", () => {
    expect(canUserAssignLead("super_admin")).toBe(true);
    expect(canUserAssignLead("admin")).toBe(true);
    expect(canUserAssignLead("sub_admin")).toBe(true);
    expect(canUserAssignLead("sales_manager")).toBe(false);
    expect(canUserAssignLead("sales_executive")).toBe(false);
  });
});
