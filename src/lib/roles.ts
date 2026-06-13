export type Role =
  | "doctor"
  | "pt"
  | "pt_aide"
  | "team_ops_admin"
  | "system_admin";

export interface RoleDef {
  id: Role;
  label: string;
  persona: string;
}

export const ROLES: RoleDef[] = [
  { id: "doctor", label: "DOCTOR", persona: "Dr. Camille Rousseau" },
  { id: "pt", label: "PHYSICAL THERAPIST", persona: "Luc Mercier, PT" },
  { id: "pt_aide", label: "PT AIDE", persona: "Inès Caron" },
  { id: "team_ops_admin", label: "TEAM OPS", persona: "Sofia Bernard" },
  { id: "system_admin", label: "SYSTEM ADMIN", persona: "root@prehab" },
];

export function roleDef(role: Role): RoleDef {
  return ROLES.find((r) => r.id === role) ?? ROLES[0];
}
