'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react';

interface RoleGuideClientProps {
  currentUserRoleSlug: string;
}

type RoleSlug =
  | 'super_admin'
  | 'admin'
  | 'sub_admin'
  | 'sales_manager'
  | 'sales_executive'
  | 'property_manager'
  | 'website_manager';

interface RoleDefinition {
  slug: RoleSlug;
  name: string;
  shortLabel: string;
  tier: string;
  tierBadge: string;
  leadVisibility: string;
  configuredBy: string;
  summary: string;
  powersAndRoutes: string[];
  restrictionsAndCeiling: string[];
  baselinePermissions: Array<{ module: string; actions: string }>;
  comparison: {
    userStaffManagement: string;
    permissionCeiling: string;
    propertiesCms: string;
    leadsPipelines: string;
    systemAudit: string;
  };
}

const ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    slug: 'super_admin',
    name: 'Super Admin',
    shortLabel: 'Platform Owner',
    tier: 'Tier 1 — Platform Owner',
    tierBadge: 'Tier 1',
    leadVisibility: 'company (unrestricted across all agencies)',
    configuredBy: 'Immutable system role (cannot be restricted via /api/permissions/user/[userId])',
    summary:
      'Top-level platform administrator with unrestricted authority to provision Admins, define allowed sub-role categories, and configure permissions without any ceiling.',
    powersAndRoutes: [
      'Create and manage Admins (/users) and view Staff across agencies (/staff)',
      'Create and manage Dynamic Forms (/custom-forms — Super Admin only)',
      'Configure Admin and Staff permissions without ceiling (/roles)',
      'Access Audit Logs (/audit-logs), Website Management (/website-management), Custom Domains (/domains), and Master Settings (/master-settings)',
      'Operates at platform/admin level; agency CRM navigation items (/leads, /appointments, /properties, /projects, /bookings, /owners, /inquiries) are hidden in Sidebar',
    ],
    restrictionsAndCeiling: [
      'Protected against self-demotion or permission restriction by PUT /api/permissions/user/[userId]',
      'Agency-level CRM operational links are intentionally omitted from the Super Admin sidebar',
    ],
    baselinePermissions: [
      { module: 'All CRM Modules', actions: 'All actions granted in baselineRoles.ts' },
      { module: 'staff_users / master_settings / system_settings', actions: 'view, create, edit, delete, assign' },
      { module: 'campaigns_lead_sources (Dynamic Forms)', actions: 'view, create, edit, delete' },
      { module: 'website_cms / integrations / audit_logs', actions: 'Full platform configuration & audit access' },
    ],
    comparison: {
      userStaffManagement: 'Manages all Admins (/users) & cross-agency Staff (/staff)',
      permissionCeiling: 'None (immutable; configures any Admin/Staff)',
      propertiesCms: 'Website Management & Custom Domains (CRM inventory hidden in sidebar)',
      leadsPipelines: 'Dynamic Forms (/custom-forms); company-wide visibility',
      systemAudit: 'Full Roles, Master Settings & Audit Logs',
    },
  },
  {
    slug: 'admin',
    name: 'Admin',
    shortLabel: 'Agency Owner',
    tier: 'Tier 2 — Tenant Administrator',
    tierBadge: 'Tier 2',
    leadVisibility: 'company (all leads within their agency)',
    configuredBy: 'Super Admin (sets permissions & allowedSubRoles)',
    summary:
      'Agency/tenant administrator who runs day-to-day agency CRM, inventory, and staff operations within the permission ceiling and sub-role categories granted by Super Admin.',
    powersAndRoutes: [
      'Create and manage Staff (/staff) strictly within own parentAdminId directory and allowedSubRoles',
      'Configure Staff permissions (/roles) up to own Admin Ceiling',
      'Full agency CRM & inventory routes: /leads, /appointments, /client-confirmations, /client-information, /lead-social-media (Admin-only in Sidebar), /properties, /projects, /bookings, /owners, /inquiries',
      'Manage agency Website Management (/website-management), Custom Domains (/domains), Master Settings (/master-settings), and Audit Logs (/audit-logs)',
    ],
    restrictionsAndCeiling: [
      'Strict Admin Ceiling: can only grant modules and actions they themselves possess (existing pre-granted staff permissions are preserved unless revoked)',
      'Cannot create or edit other Admins (/users) or access Super Admin Dynamic Forms (/custom-forms)',
      'Can only assign staff to sub-roles listed in their allowedSubRoles',
      'system_settings baseline is view only',
    ],
    baselinePermissions: [
      { module: 'leads / enquiries / clients / owners', actions: 'view, create, edit, delete, export, assign' },
      { module: 'properties / projects / bookings_transactions', actions: 'view, create, edit, delete, export, publish' },
      { module: 'site_visits / follow_ups', actions: 'view, create, edit, delete, export' },
      { module: 'staff_users / website_cms / integrations / master_settings', actions: 'view, create, edit, delete' },
      { module: 'audit_logs / system_settings', actions: 'view' },
    ],
    comparison: {
      userStaffManagement: 'Manages own Staff (/staff) within allowedSubRoles',
      permissionCeiling: 'Bounded by grants from Super Admin; enforces ceiling on Staff',
      propertiesCms: 'Full Properties, Projects, Owners, Website CMS & Domains',
      leadsPipelines: 'Full Leads, Enquiries, Appointments, Bookings & Social Media',
      systemAudit: 'Agency Staff Roles (/roles), Master Settings & Audit Logs',
    },
  },
  {
    slug: 'sub_admin',
    name: 'Sub Admin',
    shortLabel: 'Delegated Admin',
    tier: 'Tier 3 — Delegated Admin (Custom Permissions)',
    tierBadge: 'Tier 3',
    leadVisibility: 'company (within parent Admin agency, overridable per user)',
    configuredBy: 'Created & configured by parent Admin on /staff and /roles (subject to Admin ceiling)',
    summary:
      'Delegated administrator created by an Admin under their own agency. Has access to all CRM modules by default and can be customized by the parent Admin via /roles.',
    powersAndRoutes: [
      'Has access to all agency CRM, inventory, CMS, audit, and settings modules by default',
      'Company-wide lead visibility within their parent Admin’s agency by default',
      'Can view agency dashboard and manage staff/permissions if granted within their agency',
    ],
    restrictionsAndCeiling: [
      'Customizing permissions in /roles is capped by the parent Admin’s own permission ceiling',
      'Cannot access Super Admin routes (/users, /custom-forms)',
      'Scoped strictly to their parent Admin’s agency (parentAdminId)',
    ],
    baselinePermissions: [
      { module: 'All CRM Modules', actions: 'view, create, edit, delete, export, assign, publish, approve (customizable via /roles)' },
    ],
    comparison: {
      userStaffManagement: 'Per custom permissions (scoped to agency)',
      permissionCeiling: 'Capped by parent Admin ceiling',
      propertiesCms: 'Per custom permissions granted by Admin',
      leadsPipelines: 'Company scope (per custom permissions)',
      systemAudit: 'Per custom permissions granted by Admin',
    },
  },
  {
    slug: 'sales_manager',
    name: 'Sales Manager',
    shortLabel: 'Team Lead',
    tier: 'Tier 3 — Delegatable Sub-Role',
    tierBadge: 'Tier 3',
    leadVisibility: 'team (team/branch leads + directly assigned leads)',
    configuredBy: 'Parent Admin (subject to Admin Ceiling)',
    summary:
      'Team-level sales leader who manages leads, enquiries, clients, site visits, follow-ups, and bookings across their team or branch, including lead assignment.',
    powersAndRoutes: [
      'View, create, edit, export, and assign leads (/leads) within team/branch scope',
      'Manage enquiries (/inquiries), clients (/client-information), site visits & follow-ups (/appointments), and bookings (/bookings, /client-confirmations)',
      'View properties (/properties) and projects (/projects) as read-only inventory reference',
    ],
    restrictionsAndCeiling: [
      'Cannot access /users, /staff, /roles, /audit-logs, /domains, /custom-forms, /lead-social-media, or /master-settings',
      'Read-only on properties and projects; no delete on leads or bookings in baseline',
      'Lead visibility falls back to branch if team is unset, or assignedTo if both team and branch are unset',
    ],
    baselinePermissions: [
      { module: 'leads', actions: 'view, create, edit, export, assign, approve' },
      { module: 'enquiries', actions: 'view, create, edit, assign' },
      { module: 'clients', actions: 'view, create, edit, export, assign' },
      { module: 'site_visits / follow_ups', actions: 'view, create, edit, export, assign, approve' },
      { module: 'bookings_transactions', actions: 'view, create, edit' },
      { module: 'properties / projects / dashboard', actions: 'view' },
    ],
    comparison: {
      userStaffManagement: 'None',
      permissionCeiling: 'Parent Admin ceiling; no delegation',
      propertiesCms: 'Properties & Projects (view only)',
      leadsPipelines: 'Team/branch Leads, Enquiries, Clients, Visits, Bookings + assign',
      systemAudit: 'None',
    },
  },
  {
    slug: 'sales_executive',
    name: 'Sales Executive',
    shortLabel: 'Frontline Sales',
    tier: 'Tier 3 — Delegatable Sub-Role',
    tierBadge: 'Tier 3',
    leadVisibility: 'assigned (strictly own assignedTo leads only)',
    configuredBy: 'Parent Admin (subject to Admin Ceiling)',
    summary:
      'Frontline sales representative focused on working their own assigned leads, logging enquiries, updating client records, and scheduling site visits and follow-ups.',
    powersAndRoutes: [
      'View, create, and edit own assigned leads (/leads)',
      'View, create, and edit enquiries (/inquiries), clients (/client-information), and appointments (/appointments)',
      'View properties (/properties) and projects (/projects) to pitch inventory to buyers',
    ],
    restrictionsAndCeiling: [
      'Strictly limited to assignedTo leads; cannot view team or company-wide leads',
      'No delete, export, or assign actions in baseline permissions',
      'Cannot access /users, /staff, /roles, /audit-logs, /domains, /custom-forms, /lead-social-media, or /master-settings',
    ],
    baselinePermissions: [
      { module: 'leads / enquiries / clients', actions: 'view, create, edit' },
      { module: 'site_visits / follow_ups', actions: 'view, create, edit' },
      { module: 'properties / projects / dashboard', actions: 'view' },
    ],
    comparison: {
      userStaffManagement: 'None',
      permissionCeiling: 'Parent Admin ceiling; no delegation',
      propertiesCms: 'Properties & Projects (view only)',
      leadsPipelines: 'Own assigned Leads, Enquiries, Clients & Appointments (no delete/assign)',
      systemAudit: 'None',
    },
  },
  {
    slug: 'property_manager',
    name: 'Property Manager',
    shortLabel: 'Inventory & Owners',
    tier: 'Tier 3 — Delegatable Sub-Role',
    tierBadge: 'Tier 3',
    leadVisibility: 'assigned (baseline)',
    configuredBy: 'Parent Admin (subject to Admin Ceiling)',
    summary:
      'Inventory and operations specialist responsible for maintaining property listings, real estate projects, and property owner records.',
    powersAndRoutes: [
      'View, create, edit, delete, and export properties (/properties)',
      'View, create, and edit projects (/projects)',
      'View, create, edit, delete, and export property owners (/owners)',
    ],
    restrictionsAndCeiling: [
      'No baseline access to leads, enquiries, clients, appointments, bookings, or website_cms',
      'Cannot access /users, /staff, /roles, /audit-logs, /domains, /custom-forms, or /master-settings',
    ],
    baselinePermissions: [
      { module: 'properties', actions: 'view, create, edit, delete, export, approve' },
      { module: 'projects', actions: 'view, create, edit, approve' },
      { module: 'owners', actions: 'view, create, edit, delete, export' },
      { module: 'dashboard', actions: 'view' },
    ],
    comparison: {
      userStaffManagement: 'None',
      permissionCeiling: 'Parent Admin ceiling; no delegation',
      propertiesCms: 'Properties (CRUD + export), Projects (view/create/edit), Owners (CRUD + export)',
      leadsPipelines: 'None in baseline',
      systemAudit: 'None',
    },
  },
  {
    slug: 'website_manager',
    name: 'Website Manager',
    shortLabel: 'Web & CMS',
    tier: 'Tier 3 — Delegatable Sub-Role',
    tierBadge: 'Tier 3',
    leadVisibility: 'assigned (baseline)',
    configuredBy: 'Parent Admin (subject to Admin Ceiling)',
    summary:
      'Digital and CMS specialist who manages website content and updates property and project showcase details.',
    powersAndRoutes: [
      'View, create, and edit website content (/website-management)',
      'View and edit properties (/properties) and projects (/projects) for web presentation',
      'Access dashboard overview (/dashboard)',
    ],
    restrictionsAndCeiling: [
      'Custom Domains (/domains) is restricted to Super Admin and Admin only',
      'No baseline access to leads, staff_users, audit_logs, or master_settings',
    ],
    baselinePermissions: [
      { module: 'website_cms', actions: 'view, create, edit, publish' },
      { module: 'properties / projects', actions: 'view, edit' },
      { module: 'dashboard', actions: 'view' },
    ],
    comparison: {
      userStaffManagement: 'None',
      permissionCeiling: 'Parent Admin ceiling; no delegation',
      propertiesCms: 'Website CMS (view/create/edit); Properties & Projects (view/edit); no Domains',
      leadsPipelines: 'None in baseline',
      systemAudit: 'None',
    },
  },
];

const VISIBLE_ROLES_BY_SLUG: Record<string, RoleSlug[]> = {
  super_admin: [
    'super_admin',
    'admin',
    'sub_admin',
    'sales_manager',
    'sales_executive',
    'property_manager',
    'website_manager',
  ],
  admin: [
    'admin',
    'sub_admin',
    'sales_manager',
    'sales_executive',
    'property_manager',
    'website_manager',
  ],
  sub_admin: [
    'sub_admin',
    'sales_manager',
    'sales_executive',
    'property_manager',
    'website_manager',
  ],
  sales_manager: ['sales_manager', 'sales_executive'],
  sales_executive: ['sales_executive'],
  property_manager: ['property_manager'],
  website_manager: ['website_manager'],
};

export function RoleGuideClient({ currentUserRoleSlug }: RoleGuideClientProps) {
  const allowedSlugs = VISIBLE_ROLES_BY_SLUG[currentUserRoleSlug] ?? [];
  const visibleRoles = ROLE_DEFINITIONS.filter((r) => allowedSlugs.includes(r.slug));
  const [selectedSlug, setSelectedSlug] = useState<RoleSlug>(
    visibleRoles[0]?.slug ?? 'super_admin'
  );
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectedIndex = visibleRoles.findIndex((r) => r.slug === selectedSlug);
  const selectedRole = visibleRoles[selectedIndex] ?? visibleRoles[0] ?? ROLE_DEFINITIONS[0];
  const canReturnToRoles = currentUserRoleSlug === 'super_admin' || currentUserRoleSlug === 'admin';

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = visibleRoles.length;
    if (count === 0) return;
    let nextIndex: number | null = null;

    if (e.key === 'ArrowRight') {
      nextIndex = (index + 1) % count;
    } else if (e.key === 'ArrowLeft') {
      nextIndex = (index - 1 + count) % count;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = count - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      const target = visibleRoles[nextIndex];
      setSelectedSlug(target.slug);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Header Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-slate-900">
                Role Scope &amp; Powers Guide
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Reference documentation for the 6 CRM roles, permission ceilings, and lead visibility enforcement.
              </p>
            </div>
          </div>

          {canReturnToRoles && (
            <Link
              href="/roles"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition self-start sm:self-auto"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-500" />
              <span>Back to Roles &amp; Permissions</span>
            </Link>
          )}
        </div>
      </div>

      {/* Role Hierarchy & Scope Explorer */}
      <section
        aria-labelledby="role-explorer-heading"
        className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
      >
        <div className="p-5 pb-0 border-b border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div>
              <h2 id="role-explorer-heading" className="text-sm font-semibold text-slate-900">
                Roles by Hierarchy
              </h2>
              <p className="text-xs text-slate-500">
                Ordered from Tier 1 (Platform Owner) &rarr; Tier 2 (Tenant Admin) &rarr; Tier 3 (Delegatable Sub-Roles).
              </p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="CRM Roles"
            className="flex flex-wrap gap-1 -mb-px"
          >
            {visibleRoles.map((role, index) => {
              const isSelected = role.slug === selectedSlug;
              return (
                <button
                  key={role.slug}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`role-tab-${role.slug}`}
                  aria-selected={isSelected}
                  aria-controls={`role-panel-${role.slug}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setSelectedSlug(role.slug)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium border-b-2 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-inset ${
                    isSelected
                      ? 'border-blue-600 text-blue-700 bg-blue-50/50 font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <span>{role.name}</span>
                  <span className="text-[10px] rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">
                    {role.tierBadge}
                  </span>
                  {isSelected && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-800">
                      <Check className="w-2.5 h-2.5" />
                      Active
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div
          role="tabpanel"
          id={`role-panel-${selectedRole.slug}`}
          aria-labelledby={`role-tab-${selectedRole.slug}`}
          tabIndex={0}
          className="p-5 space-y-5 focus:outline-none"
        >
          {/* Role Summary Banner */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-lg bg-slate-50 border border-slate-200 p-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold text-slate-900">{selectedRole.name}</h3>
                <span className="inline-flex items-center rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-xs font-medium text-blue-700">
                  {selectedRole.tier}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{selectedRole.summary}</p>
            </div>
          </div>

          {/* Key Metadata Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-slate-200 p-3.5 space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Lead Visibility Scope
              </div>
              <div className="text-xs font-medium text-slate-900">{selectedRole.leadVisibility}</div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3.5 space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Configured By
              </div>
              <div className="text-xs font-medium text-slate-900">{selectedRole.configuredBy}</div>
            </div>
          </div>

          {/* Powers & Restrictions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-slate-200 p-4 space-y-2.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wide">
                  Powers &amp; Accessible Routes
                </h4>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                {selectedRole.powersAndRoutes.map((item) => (
                  <li key={item} className="leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-slate-200 p-4 space-y-2.5">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wide">
                  Restrictions &amp; Ceiling
                </h4>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                {selectedRole.restrictionsAndCeiling.map((item) => (
                  <li key={item} className="leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Baseline Module Permissions */}
          <div className="rounded-lg border border-slate-200 overflow-hidden">
            <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center gap-2">
              <Users className="w-3.5 h-3.5 text-slate-500" />
              <h4 className="text-xs font-semibold text-slate-900">Baseline Module Permissions</h4>
            </div>
            <div className="divide-y divide-slate-100">
              {selectedRole.baselinePermissions.map((entry) => (
                <div
                  key={entry.module}
                  className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                >
                  <span className="font-mono font-medium text-slate-800">{entry.module}</span>
                  <span className="text-slate-600">{entry.actions}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
