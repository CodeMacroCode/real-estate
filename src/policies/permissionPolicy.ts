import { CRMModule, IRole, ModulePermissionConfig, PermissionAction } from '../types';

/**
 * Evaluates whether a given role holds the requested permission action on a target module.
 * 
 * Strict Least-Privilege / Fail-Closed Design:
 * 1. Missing role, null, non-object, or empty permissions immediately evaluate to false.
 * 2. Unconditional slug shortcuts (including super_admin) are strictly prohibited.
 *    Every role must possess an authoritative, valid permissions array with the explicit action grant.
 * 3. An action is granted IF AND ONLY IF it is explicitly present in the module's action list.
 * 4. 'view' does NOT imply 'edit' or 'export'.
 * 5. 'edit' does NOT imply 'publish' or 'approve'.
 * 6. 'create' does NOT imply 'assign'.
 */
export function hasPermission(
  role: Partial<IRole> | null | undefined,
  module: CRMModule,
  action: PermissionAction
): boolean {
  if (!role || typeof role !== 'object') {
    return false;
  }

  if (!role.permissions || !Array.isArray(role.permissions) || role.permissions.length === 0) {
    return false;
  }

  const moduleConfig = role.permissions.find(
    (p: any) => p && typeof p === 'object' && p.module === module
  );

  if (!moduleConfig || !Array.isArray(moduleConfig.actions) || moduleConfig.actions.length === 0) {
    return false;
  }

  return moduleConfig.actions.includes(action);
}

export function canView(role: Partial<IRole> | any, module: CRMModule): boolean {
  return hasPermission(role, module, 'view');
}

export function canCreate(role: Partial<IRole> | any, module: CRMModule): boolean {
  return hasPermission(role, module, 'create');
}

export function canEdit(role: Partial<IRole> | any, module: CRMModule): boolean {
  return hasPermission(role, module, 'edit');
}

export function canDelete(role: Partial<IRole> | any, module: CRMModule): boolean {
  return hasPermission(role, module, 'delete');
}

export function canExport(role: Partial<IRole> | any, module: CRMModule): boolean {
  return hasPermission(role, module, 'export');
}

export function canAssign(role: Partial<IRole> | any, module: CRMModule): boolean {
  return hasPermission(role, module, 'assign');
}

export function canPublish(role: Partial<IRole> | any, module: CRMModule): boolean {
  return hasPermission(role, module, 'publish');
}

export function canApprove(role: Partial<IRole> | any, module: CRMModule): boolean {
  return hasPermission(role, module, 'approve');
}

/** Drop empty-action entries and deduplicate actions within each module. */
export function sanitizePermissions(
  permissions: ModulePermissionConfig[] | null | undefined,
): ModulePermissionConfig[] {
  if (!Array.isArray(permissions)) return [];
  return permissions
    .filter(
      (p) =>
        p &&
        typeof p === 'object' &&
        typeof p.module === 'string' &&
        Array.isArray(p.actions) &&
        p.actions.length > 0,
    )
    .map((p) => {
      const clean: ModulePermissionConfig = {
        module: p.module,
        actions: Array.from(new Set(p.actions)),
      };
      if (p.leadVisibilityScope) {
        clean.leadVisibilityScope = p.leadVisibilityScope;
      }
      return clean;
    });
}

/**
 * Resolve effective user permissions, honoring explicit empty custom overrides
 * (hasCustomPermissions === true) while staying compatible with legacy records.
 */
export function resolveEffectivePermissions(
  user:
    | {
        customPermissions?: ModulePermissionConfig[];
        hasCustomPermissions?: boolean;
      }
    | null
    | undefined,
  rolePermissions: ModulePermissionConfig[] | null | undefined,
): ModulePermissionConfig[] {
  if (
    user &&
    (user.hasCustomPermissions === true ||
      (Array.isArray(user.customPermissions) && user.customPermissions.length > 0))
  ) {
    return sanitizePermissions(user.customPermissions);
  }
  return sanitizePermissions(rolePermissions);
}

/** Clamp permissions to an Admin's authorized module/action ceiling. */
export function clampPermissionsToCeiling(
  permissions: ModulePermissionConfig[],
  ceiling: ModulePermissionConfig[] | null | undefined,
): ModulePermissionConfig[] {
  const clean = sanitizePermissions(permissions);
  if (!ceiling) return clean;
  return clean
    .map((perm) => {
      const allowed = ceiling.find((c) => c.module === perm.module);
      if (!allowed || !Array.isArray(allowed.actions)) return null;
      const filteredActions = perm.actions.filter((act) =>
        allowed.actions.includes(act),
      );
      if (filteredActions.length === 0) return null;
      return { ...perm, actions: filteredActions };
    })
    .filter((item): item is ModulePermissionConfig => item !== null);
}

/** True for tenant Admin and delegated Sub Admin roles. */
export function isAgencyAdminRole(roleSlug?: string | null): boolean {
  return roleSlug === 'admin' || roleSlug === 'sub_admin';
}

/** Resolve the owning tenant Admin ID for an Admin or Sub Admin user. */
export function getAgencyAdminId(
  user: { _id?: any; parentAdminId?: any } | null | undefined,
  roleSlug?: string | null,
): string | undefined {
  if (!user) return undefined;
  if (roleSlug === 'sub_admin' && user.parentAdminId) {
    return String(user.parentAdminId);
  }
  if (roleSlug === 'admin' || roleSlug === 'sub_admin') {
    return user._id ? String(user._id) : undefined;
  }
  return undefined;
}
