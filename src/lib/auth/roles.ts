export type UserRole = 'client' | 'contractor' | 'admin';

export const ROLE_DASHBOARDS: Record<UserRole, string> = {
  client: '/client',
  contractor: '/contractor',
  admin: '/admin',
};

export function getDashboardForRole(role: UserRole): string {
  return ROLE_DASHBOARDS[role] || '/client';
}
