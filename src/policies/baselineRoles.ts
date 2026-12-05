import {
  BaselineRoleSlug,
  CRMModule,
  IRole,
  LeadVisibilityScope,
  PERMISSION_ACTIONS,
  PermissionAction,
  CRM_MODULES,
} from "../types";

export interface BaselineRoleDefinition {
  name: string;
  slug: BaselineRoleSlug;
  description: string;
  isSystem: boolean;
  leadVisibilityScope: LeadVisibilityScope;
  permissions: {
    module: CRMModule;
    actions: PermissionAction[];
    leadVisibilityScope?: LeadVisibilityScope;
  }[];
}

const ALL_ACTIONS: PermissionAction[] = [...PERMISSION_ACTIONS];

export const BASELINE_ROLES: BaselineRoleDefinition[] = [
  {
    name: "Super Admin",
    slug: "super_admin",
    description:
      "Full system access across all CRM modules, user management, security, and administrative settings.",
    isSystem: true,
    leadVisibilityScope: "company",
    permissions: CRM_MODULES.map((module) => ({
      module,
      actions: [...ALL_ACTIONS],
      leadVisibilityScope: "company",
    })),
  },
  {
    name: "Admin",
    slug: "admin",
    description:
      "Operational business administrator managing users, properties, pipelines, and day-to-day operations with least-privilege boundary on master system settings.",
    isSystem: true,
    leadVisibilityScope: "company",
    permissions: [
      { module: "dashboard", actions: ["view", "export"] },
      {
        module: "leads",
        actions: [
          "view",
          "create",
          "edit",
          "delete",
          "export",
          "assign",
          "approve",
        ],
        leadVisibilityScope: "company",
      },
      {
        module: "enquiries",
        actions: ["view", "create", "edit", "delete", "export", "assign"],
      },
      {
        module: "clients",
        actions: ["view", "create", "edit", "delete", "export", "assign"],
      },
      {
        module: "owners",
        actions: ["view", "create", "edit", "delete", "export"],
      },
      {
        module: "properties",
        actions: [
          "view",
          "create",
          "edit",
          "delete",
          "export",
          "approve",
          "publish",
        ],
      },
      {
        module: "residential_properties",
        actions: [
          "view",
          "create",
          "edit",
          "delete",
          "export",
          "approve",
          "publish",
        ],
      },
      {
        module: "commercial_properties",
        actions: [
          "view",
          "create",
          "edit",
          "delete",
          "export",
          "approve",
          "publish",
        ],
      },
      {
        module: "plots_land",
        actions: [
          "view",
          "create",
          "edit",
          "delete",
          "export",
          "approve",
          "publish",
        ],
      },
      {
        module: "rental_leasing",
        actions: ["view", "create", "edit", "delete", "export", "approve"],
      },
      {
        module: "pre_leased_investment",
        actions: ["view", "create", "edit", "delete", "export", "approve"],
      },
      {
        module: "projects",
        actions: [
          "view",
          "create",
          "edit",
          "delete",
          "export",
          "approve",
          "publish",
        ],
      },
      {
        module: "site_visits",
        actions: [
          "view",
          "create",
          "edit",
          "delete",
          "export",
          "assign",
          "approve",
        ],
      },
      {
        module: "follow_ups",
        actions: ["view", "create", "edit", "delete", "export", "assign"],
      },
      {
        module: "tasks",
        actions: ["view", "create", "edit", "delete", "export", "assign"],
      },
      {
        module: "sales_pipeline",
        actions: ["view", "create", "edit", "delete", "export", "approve"],
      },
      {
        module: "rental_leasing_pipeline",
        actions: ["view", "create", "edit", "delete", "export", "approve"],
      },
      {
        module: "investment_pipeline",
        actions: ["view", "create", "edit", "delete", "export", "approve"],
      },
      {
        module: "bookings_transactions",
        actions: ["view", "create", "edit", "delete", "export", "approve"],
      },
      {
        module: "documents",
        actions: ["view", "create", "edit", "delete", "export", "approve"],
      },
      {
        module: "communications",
        actions: ["view", "create", "edit", "export"],
      },
      {
        module: "campaigns_lead_sources",
        actions: ["view", "create", "edit", "delete", "export"],
      },
      {
        module: "staff_users",
        actions: ["view", "create", "edit", "export", "assign"],
      },
      { module: "reports", actions: ["view", "export"] },
      { module: "website_cms", actions: ["view", "create", "edit", "publish"] },
      {
        module: "media_library",
        actions: ["view", "create", "edit", "delete"],
      },
      { module: "notifications", actions: ["view", "create", "edit"] },
      { module: "integrations", actions: ["view", "edit"] },
      { module: "import_export", actions: ["view", "create", "export"] },
      { module: "audit_logs", actions: ["view", "export"] },
      { module: "master_settings", actions: ["view", "edit"] },
      { module: "system_settings", actions: ["view"] },
    ],
  },
  {
    name: "Sales Manager",
    slug: "sales_manager",
    description:
      "Supervises sales team activities, manages team leads within team visibility scope, site visits, follow-ups, and sales pipelines.",
    isSystem: true,
    leadVisibilityScope: "team",
    permissions: [
      { module: "dashboard", actions: ["view"] },
      {
        module: "leads",
        actions: ["view", "create", "edit", "export", "assign", "approve"],
        leadVisibilityScope: "team",
      },
      { module: "enquiries", actions: ["view", "create", "edit", "assign"] },
      {
        module: "clients",
        actions: ["view", "create", "edit", "export", "assign"],
      },
      { module: "properties", actions: ["view"] },
      { module: "residential_properties", actions: ["view"] },
      { module: "commercial_properties", actions: ["view"] },
      { module: "plots_land", actions: ["view"] },
      { module: "projects", actions: ["view"] },
      {
        module: "site_visits",
        actions: ["view", "create", "edit", "export", "assign", "approve"],
      },
      {
        module: "follow_ups",
        actions: ["view", "create", "edit", "export", "assign"],
      },
      { module: "tasks", actions: ["view", "create", "edit", "assign"] },
      {
        module: "sales_pipeline",
        actions: ["view", "create", "edit", "export", "approve"],
      },
      { module: "bookings_transactions", actions: ["view", "create", "edit"] },
      { module: "documents", actions: ["view", "create", "edit"] },
      { module: "communications", actions: ["view", "create"] },
      { module: "reports", actions: ["view", "export"] },
      { module: "notifications", actions: ["view"] },
    ],
  },
  {
    name: "Sales Executive",
    slug: "sales_executive",
    description:
      "Frontline sales representative handling assigned leads, conducting follow-ups, scheduling site visits, and managing communication.",
    isSystem: true,
    leadVisibilityScope: "assigned",
    permissions: [
      { module: "dashboard", actions: ["view"] },
      {
        module: "leads",
        actions: ["view", "create", "edit"],
        leadVisibilityScope: "assigned",
      },
      { module: "enquiries", actions: ["view", "create", "edit"] },
      { module: "clients", actions: ["view", "create", "edit"] },
      { module: "properties", actions: ["view"] },
      { module: "residential_properties", actions: ["view"] },
      { module: "commercial_properties", actions: ["view"] },
      { module: "plots_land", actions: ["view"] },
      { module: "projects", actions: ["view"] },
      { module: "site_visits", actions: ["view", "create", "edit"] },
      { module: "follow_ups", actions: ["view", "create", "edit"] },
      { module: "tasks", actions: ["view", "create", "edit"] },
      { module: "sales_pipeline", actions: ["view", "create", "edit"] },
      { module: "documents", actions: ["view", "create"] },
      { module: "communications", actions: ["view", "create"] },
      { module: "notifications", actions: ["view"] },
    ],
  },
  {
    name: "Property Manager",
    slug: "property_manager",
    description:
      "Manages property inventory, owners, tenants, and lease/rental listings with verification authority.",
    isSystem: true,
    leadVisibilityScope: "assigned",
    permissions: [
      { module: "dashboard", actions: ["view"] },
      {
        module: "properties",
        actions: ["view", "create", "edit", "delete", "export", "approve"],
      },
      {
        module: "residential_properties",
        actions: ["view", "create", "edit", "delete", "export", "approve"],
      },
      {
        module: "commercial_properties",
        actions: ["view", "create", "edit", "delete", "export", "approve"],
      },
      {
        module: "plots_land",
        actions: ["view", "create", "edit", "delete", "export", "approve"],
      },
      {
        module: "rental_leasing",
        actions: ["view", "create", "edit", "delete", "export", "approve"],
      },
      {
        module: "pre_leased_investment",
        actions: ["view", "create", "edit", "delete", "export", "approve"],
      },
      { module: "projects", actions: ["view", "create", "edit", "approve"] },
      {
        module: "owners",
        actions: ["view", "create", "edit", "delete", "export"],
      },
      {
        module: "rental_leasing_pipeline",
        actions: ["view", "create", "edit", "export", "approve"],
      },
      {
        module: "documents",
        actions: ["view", "create", "edit", "delete", "export"],
      },
      {
        module: "media_library",
        actions: ["view", "create", "edit", "delete"],
      },
      { module: "notifications", actions: ["view"] },
    ],
  },
  {
    name: "Website Manager",
    slug: "website_manager",
    description:
      "Manages website content, media assets, blog, SEO, and prepares property and project listings for web presentation.",
    isSystem: true,
    leadVisibilityScope: "assigned",
    permissions: [
      { module: "dashboard", actions: ["view"] },
      { module: "website_cms", actions: ["view", "create", "edit", "publish"] },
      {
        module: "media_library",
        actions: ["view", "create", "edit", "delete", "export"],
      },
      { module: "properties", actions: ["view", "edit"] },
      { module: "projects", actions: ["view", "edit"] },
      { module: "notifications", actions: ["view"] },
    ],
  },
  {
    name: "Sub Admin",
    slug: "sub_admin",
    description:
      "Delegated administrator created by an Admin with full access to all CRM modules by default (customizable via /roles), scoped to their agency.",
    isSystem: true,
    leadVisibilityScope: "company",
    permissions: CRM_MODULES.map((module) => ({
      module,
      actions: [...ALL_ACTIONS],
      leadVisibilityScope: "company",
    })),
  },
  {
    name: "Management / Viewer",
    slug: "management_viewer",
    description:
      "Executive viewer with read-only access to company dashboards and operational reports. No record modification permitted.",
    isSystem: true,
    leadVisibilityScope: "company",
    permissions: [
      { module: "dashboard", actions: ["view"] },
      { module: "reports", actions: ["view", "export"] },
      { module: "sales_pipeline", actions: ["view"] },
      { module: "rental_leasing_pipeline", actions: ["view"] },
      { module: "investment_pipeline", actions: ["view"] },
      { module: "properties", actions: ["view"] },
    ],
  },
];
