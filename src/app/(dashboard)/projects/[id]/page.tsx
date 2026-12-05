import React from "react";
import { redirect } from "next/navigation";
import { getServerAuthContext } from "@/lib/auth/session";
import { hasPermission } from "@/policies/permissionPolicy";
import ProjectInventoryTreeClient from "./ProjectInventoryTreeClient";

export const dynamic = "force-dynamic";

export default async function ProjectInventoryTreePage() {
  const authContext = await getServerAuthContext();
  if (!authContext) {
    redirect("/login");
  }

  if (!hasPermission(authContext.role, "projects", "view")) {
    redirect("/dashboard");
  }

  return <ProjectInventoryTreeClient />;
}
