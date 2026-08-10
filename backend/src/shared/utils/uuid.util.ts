/**
 * Validates if a string is a valid RFC 4122 UUID (v1-v5).
 * Acts as a TypeScript type guard narrowing string | null | undefined to string.
 */
export function isUuid(val?: string | null): val is string {
  if (!val || typeof val !== 'string') return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim());
}
