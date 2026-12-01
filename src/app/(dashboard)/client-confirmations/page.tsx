import React from "react";
import { redirect } from "next/navigation";
import { getServerAuthContext } from "@/lib/auth/session";
import { hasPermission } from "@/policies/permissionPolicy";
import ClientConfirmationsClient from "./ClientConfirmationsClient";

export const dynamic = "force-dynamic";

export default async function ClientConfirmationsPage() {
  const authContext = await getServerAuthContext();
  if (!authContext) {
    redirect("/login");
  }

  if (!hasPermission(authContext.role, "bookings_transactions", "view")) {
    redirect("/dashboard");
  }

  return <ClientConfirmationsClient />;
}
