export const ALLOWED_EMAIL_DOMAIN = "@unach.mx";

export function isUnachEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return normalized.endsWith(ALLOWED_EMAIL_DOMAIN);
}
