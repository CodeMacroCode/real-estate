import React from "react";
import { redirect } from "next/navigation";
import { getServerAuthContext } from "@/lib/auth/session";
import { hasPermission } from "@/policies/permissionPolicy";
import ClientProfileDetailClient from "./ClientProfileDetailClient";

export const dynamic = "force-dynamic";

export default async function ClientProfileDetailPage() {
  const authContext = await getServerAuthContext();
  if (!authContext) {
    redirect("/login");
  }

  if (!hasPermission(authContext.role, "clients", "view")) {
    redirect("/dashboard");
  }

  return <ClientProfileDetailClient />;
}
