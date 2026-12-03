export type AccountRole = "admin" | "staff" | "customer";

export interface AuthenticatedUser {
  id: string;
  email: string;
  displayName: string;
  role: AccountRole;
  staffId: string | null;
}

export function isAuthenticatedUser(value: unknown): value is AuthenticatedUser {
  if (typeof value !== "object" || value === null) return false;

  return (
    "id" in value &&
    typeof value.id === "string" &&
    "email" in value &&
    typeof value.email === "string" &&
    "displayName" in value &&
    typeof value.displayName === "string" &&
    "role" in value &&
    (value.role === "admin" || value.role === "staff" || value.role === "customer") &&
    "staffId" in value &&
    (value.staffId === null || typeof value.staffId === "string")
  );
}
