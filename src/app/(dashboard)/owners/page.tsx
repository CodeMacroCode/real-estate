import React from "react";
import { redirect } from "next/navigation";
import { getServerAuthContext } from "@/lib/auth/session";
import { hasPermission } from "@/policies/permissionPolicy";
import { getSsrOwners } from "@/services/ownerService";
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

  // SSR Data Preload: Direct MongoDB execution with Multi-Tenant Scoping
  const { owners, pagination } = await getSsrOwners({
    userId: authContext.user._id,
    roleSlug,
    search,
    ownershipType,
    page,
    limit,
    deleted,
  });

  return (
    <div className="space-y-6">
      <OwnersClient
        initialOwners={JSON.parse(JSON.stringify(owners))}
        pagination={pagination}
        currentUser={JSON.parse(JSON.stringify(authContext.user))}
        roleSlug={roleSlug}
      />
    </div>
  );
}
