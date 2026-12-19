export type TabId = 'overview' | 'reports' | 'articles' | 'administration' | 'pos' | 'achat' | 'client' | 'catalogue';

// Rôles ayant accès à tout le menu (comparaison insensible à la casse)
const FULL_ACCESS_ROLES = ['owner', 'manager', 'proprietaire', 'gestionnaire'];

// Onglets accessibles aux autres rôles
export const RESTRICTED_TABS: readonly TabId[] = ['pos', 'catalogue'];

export function hasFullAccess(role?: string | null, isSuperAdmin = false): boolean {
  return isSuperAdmin || FULL_ACCESS_ROLES.includes((role ?? '').toLowerCase());
}

export function isTabAllowed(tab: TabId, fullAccess: boolean): boolean {
  return fullAccess || RESTRICTED_TABS.includes(tab);
}
