import React from "react";
import { redirect } from "next/navigation";
import { getServerAuthContext } from "@/lib/auth/session";
import { hasPermission } from "@/policies/permissionPolicy";
import AppointmentsClient from "./AppointmentsClient";

export const dynamic = "force-dynamic";

export default async function AppointmentsPage() {
  const authContext = await getServerAuthContext();
  if (!authContext) {
    redirect("/login");
  }

  if (
    !hasPermission(authContext.role, "site_visits", "view") &&
    !hasPermission(authContext.role, "follow_ups", "view")
  ) {
    redirect("/dashboard");
  }

  return <AppointmentsClient />;
}
