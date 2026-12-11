import React from "react";
import { redirect } from "next/navigation";
import { getServerAuthContext } from "@/lib/auth/session";
import { hasPermission, isAgencyAdminRole, getAgencyAdminId } from "@/policies/permissionPolicy";
import { getSsrOwners } from "@/services/ownerService";
import { getSsrMasterOptions } from "@/services/masterService";
import { OwnersClient } from "./OwnersClient";

export const dynamic = "force-dynamic";

export default async function OwnersPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const authContext = await getServerAuthContext();
  if (!authContext) {
    redirect("/login");
  }

  if (!hasPermission(authContext.role, "owners", "view")) {
    redirect("/dashboard");
  }

  const roleSlug = authContext.role?.slug || "";
  const params = await searchParams;

  const search = params.search;
  const ownershipType = params.ownershipType;
  const page = parseInt(params.page || "1", 10);
  const limit = parseInt(params.limit || "20", 10);
  const deleted = params.deleted === "true";

  const isAdmin = isAgencyAdminRole(roleSlug);
  const effectiveUserId = getAgencyAdminId(authContext.user, roleSlug) || authContext.user._id;

  // SSR Data Preload: Direct MongoDB execution with Multi-Tenant Scoping
  const [{ owners, pagination }, masterOwnershipTypes] = await Promise.all([
    getSsrOwners({
      userId: authContext.user._id,
      roleSlug,
      search,
      ownershipType,
      page,
      limit,
      deleted,
    }),
    getSsrMasterOptions({
      userId: effectiveUserId,
      roleSlug: isAdmin ? "admin" : roleSlug,
      category: "ownership_types",
    }),
  ]);

  return (
    <div className="space-y-6">
      <OwnersClient
        initialOwners={JSON.parse(JSON.stringify(owners))}
        pagination={pagination}
        masterOwnershipTypes={JSON.parse(JSON.stringify(masterOwnershipTypes))}
        currentUser={JSON.parse(JSON.stringify(authContext.user))}
        roleSlug={roleSlug}
      />
    </div>
  );
}
