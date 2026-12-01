"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  History,
  Building2,
  PhoneIncoming,
  Briefcase,
  Layers,
  Globe,
  Settings,
  ChevronRight,
  Calendar,
  CheckCircle,
  FileSpreadsheet,
  Share2,
  FolderLock,
  BadgeCheck,
  LucideSparkles,
  Link2,
  BookOpen,
} from "lucide-react";
import { SafeUser } from "@/types";
import { hasPermission } from "@/policies/permissionPolicy";

interface SidebarProps {
  user?: SafeUser | null;
}

export function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();

  const role = user?.role;
  const roleSlug = role?.slug || "";
  const isSuperAdmin = roleSlug === "super_admin";
  const isAdmin = roleSlug === "admin" || roleSlug === "sub_admin";
  const isSubRole = !isSuperAdmin && !isAdmin;

  const can = (
    module: Parameters<typeof hasPermission>[1],
    action: Parameters<typeof hasPermission>[2] = "view",
  ) => hasPermission(role, module, action);

  // Role-wise & permission-gated navigation items
  const navItems = [
    {
      name: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
      active: pathname === "/dashboard",
      visible: can("dashboard"),
    },
    {
      name: "Dynamic Forms",
      href: "/custom-forms",
      icon: FileSpreadsheet,
      active: pathname.startsWith("/custom-forms"),
      visible: isSuperAdmin && can("campaigns_lead_sources"),
    },
    {
      name: "Users (Admins)",
      href: "/users",
      icon: Users,
      active: pathname === "/users",
      visible: isSuperAdmin && can("staff_users"),
    },
    {
      name: "Staff Management",
      href: "/staff",
      icon: Briefcase,
      active: pathname.startsWith("/staff"),
      visible: (isSuperAdmin || isAdmin) && can("staff_users"),
    },
    {
      name: "Roles & Permissions",
      href: "/roles",
      icon: ShieldCheck,
      active: pathname === "/roles",
      visible:
        (isSuperAdmin || isAdmin) &&
        (can("system_settings") || can("master_settings")),
    },
    {
      name: "Audit Logs",
      href: "/audit-logs",
      icon: History,
      active: pathname.startsWith("/audit-logs"),
      visible: (isSuperAdmin || isAdmin) && can("audit_logs"),
    },
    {
      name: "Admin Website Management",
      href: "/website-management",
      icon: Globe,
      active: pathname.startsWith("/website-management"),
      visible: can("website_cms"),
    },
    {
      name: "Custom Domains",
      href: "/domains",
      icon: Link2,
      active: pathname.startsWith("/domains"),
      visible: (isSuperAdmin || isAdmin) && can("website_cms"),
    },
  ].filter((item) => item.visible);

  // Leads & CRM Modules
  const leadCrmItems = [
    {
      name: "Leads & Enquiries",
      href: "/leads",
      icon: PhoneIncoming,
      active: pathname.startsWith("/leads"),
      visible: !isSuperAdmin && can("leads"),
    },
    {
      name: "Appointments & Meetings",
      href: "/appointments",
      icon: Calendar,
      active: pathname.startsWith("/appointments"),
      visible: !isSuperAdmin && (can("site_visits") || can("follow_ups")),
    },
    {
      name: "Client Confirmations",
      href: "/client-confirmations",
      icon: CheckCircle,
      active: pathname.startsWith("/client-confirmations"),
      visible: !isSuperAdmin && can("bookings_transactions"),
    },
    {
      name: "Client Information (CRM)",
      href: "/client-information",
      icon: Users,
      active: pathname.startsWith("/client-information"),
      visible: !isSuperAdmin && can("clients"),
    },
    {
      name: "Lead Social Media",
      href: "/lead-social-media",
      icon: Share2,
      active: pathname.startsWith("/lead-social-media"),
      visible: isAdmin && (can("campaigns_lead_sources") || can("integrations")),
    },
  ].filter((item) => item.visible);

  // Properties & Real Estate Engine Modules (for Agency Admin & Staff)
  const propertiesCrmItems = [
    {
      name: "Properties Inventory",
      href: "/properties",
      icon: Building2,
      active: pathname.startsWith("/properties"),
      visible: !isSuperAdmin && can("properties"),
    },
    {
      name: "Projects & Units",
      href: "/projects",
      icon: Layers,
      active: pathname.startsWith("/projects"),
      visible: !isSuperAdmin && can("projects"),
    },
    {
      name: "Client Track Record",
      href: "/bookings",
      icon: FolderLock,
      active: pathname.startsWith("/bookings"),
      visible: !isSuperAdmin && can("bookings_transactions"),
    },
    {
      name: "Property Owners",
      href: "/owners",
      icon: Briefcase,
      active: pathname.startsWith("/owners"),
      visible: !isSuperAdmin && can("owners"),
    },
    {
      name: "Website Inquiries",
      href: "/inquiries",
      icon: PhoneIncoming,
      active: pathname.startsWith("/inquiries"),
      visible: !isSuperAdmin && can("enquiries"),
    },
    {
      name: "Master Settings",
      href: "/master-settings",
      icon: Settings,
      active: pathname.startsWith("/master-settings"),
      visible: (isSuperAdmin || isAdmin) && can("master_settings"),
    },
  ].filter((item) => item.visible);

  return (
    <aside className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white">
      {/* Brand Header */}
      <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white font-bold text-lg shadow-sm">
          RE
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-bold tracking-tight text-slate-900">
            Real Estate CRM
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-blue-600">
            {isSuperAdmin
              ? "Super Admin Portal"
              : isAdmin
                ? "Admin Portal"
                : `${user?.role?.name || "Staff"} Workspace`}
          </span>
        </div>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
        <div>
          <div className="px-2 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {isSubRole ? "Staff Workspace" : "Management Modules"}
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    item.active
                      ? "bg-blue-50 text-blue-700 font-semibold shadow-sm"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${item.active ? "text-blue-600" : "text-slate-400"}`}
                  />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Leads & CRM Navigation */}
        {leadCrmItems.length > 0 && (
          <div>
            <div className="px-2 mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <span>Leads & CRM</span>
              <span className="text-[9px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded font-bold">
                Leads
              </span>
            </div>
            <nav className="space-y-1">
              {leadCrmItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      item.active
                        ? "bg-blue-50 text-blue-700 font-semibold shadow-sm"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 ${item.active ? "text-blue-600" : "text-slate-400"}`}
                    />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}

        {/* Social Media Content Navigation */}
        {/*   {socialMediaItems.length > 0 && (
          <div>
            <div className="px-2 mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <span>Social Media Content</span>
              <span className="text-[9px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-bold">
                Social
              </span>
            </div>
            <nav className="space-y-1">
              {socialMediaItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      item.active
                        ? "bg-blue-50 text-blue-700 font-semibold shadow-sm"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 ${item.active ? "text-blue-600" : "text-slate-400"}`}
                    />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        )} */}

        {/* Properties & Real Estate Engine Navigation */}
        {propertiesCrmItems.length > 0 && (
          <div>
            <div className="px-2 mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <span>Properties & Inventory</span>
              <span className="text-[9px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-bold">
                Properties
              </span>
            </div>
            <nav className="space-y-1">
              {propertiesCrmItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      item.active
                        ? "bg-blue-50 text-blue-700 font-semibold shadow-sm"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 ${item.active ? "text-blue-600" : "text-slate-400"}`}
                    />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}

        {/* Role Guide at the end of sidebar navigation */}
        <div className="pt-2 border-t border-slate-100">
          <nav aria-label="Reference" className="space-y-1">
            <Link
              href="/roles/guide"
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                pathname.startsWith("/roles/guide")
                  ? "bg-blue-50 text-blue-700 font-semibold shadow-sm"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <BookOpen
                className={`w-4 h-4 ${pathname.startsWith("/roles/guide") ? "text-blue-600" : "text-slate-400"}`}
              />
              <span>Role Guide</span>
            </Link>
          </nav>
        </div>
      </div>

      {/* User Footer Summary */}
      {user && (
        <div className="border-t border-slate-200 p-4 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-blue-700 font-bold text-xs">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-semibold text-slate-900 truncate">
                {user.name}
              </span>
              <span className="text-[11px] text-slate-500 truncate capitalize">
                {user.role?.name ||
                  user.role?.slug?.replace(/_/g, " ") ||
                  "Staff Member"}
              </span>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
