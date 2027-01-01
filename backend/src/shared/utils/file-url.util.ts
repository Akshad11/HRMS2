/**
 * Normalizes a document file URL to prevent hardcoded localhost / private IP addresses
 * from breaking file downloads and previews on live production / VPS deployments.
 *
 * Examples:
 * - "http://localhost:5000/api/v1/files/download/portal-documents/1792297543463-Resume.pdf"
 *   -> "/api/v1/files/download/portal-documents/1792297543463-Resume.pdf" (or `${STORAGE_PUBLIC_URL}/api/v1/...`)
 * - "http://127.0.0.1:30004/api/v1/files/download/portal-documents/1792297543463-Resume.pdf"
 *   -> "/api/v1/files/download/portal-documents/1792297543463-Resume.pdf"
 * - "/api/v1/files/download/portal-documents/1792297543463-Resume.pdf"
 *   -> "/api/v1/files/download/portal-documents/1792297543463-Resume.pdf"
 * - "portal-documents/1792297543463-Resume.pdf"
 *   -> "/api/v1/files/download/portal-documents/1792297543463-Resume.pdf"
 */
export function normalizeFileUrl(rawUrl?: string | null): string {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return '';
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return '';
  }

  const rawPrefix = process.env.API_PREFIX || 'api/v1';
  const prefix = rawPrefix.replace(/^\/+|\/+$/g, '');

  const publicBase = (
    process.env.STORAGE_PUBLIC_URL ||
    process.env.APP_URL ||
    process.env.BACKEND_URL ||
    process.env.PUBLIC_URL ||
    ''
  ).trim();

  const cleanBase = publicBase.replace(/\/+$/, '');

  // 1. Detect localhost or 127.0.0.1 URLs (with any port) containing /files/download/
  const localhostDownloadRegex = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/api\/v1|\/api)?\/files\/download\/(.+)$/i;
  const match = trimmed.match(localhostDownloadRegex);

  if (match) {
    const relativePath = match[4].replace(/^\/+/, '');
    if (cleanBase) {
      return `${cleanBase}/${prefix}/files/download/${relativePath}`;
    }
    return `/${prefix}/files/download/${relativePath}`;
  }

  // 2. If it's already a relative path starting with /api/v1/files/download/ or /api/files/download/
  if (trimmed.startsWith(`/${prefix}/files/download/`) || trimmed.startsWith('/api/v1/files/download/')) {
    if (cleanBase) {
      const cleanPath = trimmed.replace(/^\/+/, '');
      return `${cleanBase}/${cleanPath}`;
    }
    return trimmed;
  }

  // 3. If it's a bare relative storage path (e.g. portal-documents/..., tenants/..., general/...)
  const knownStoragePrefixes = ['portal-documents/', 'tenants/', 'general/', 'policies-handbooks/', 'company-policies/', 'bgv/'];
  if (knownStoragePrefixes.some((p) => trimmed.startsWith(p))) {
    const cleanPath = trimmed.replace(/^\/+/, '');
    if (cleanBase) {
      return `${cleanBase}/${prefix}/files/download/${cleanPath}`;
    }
    return `/${prefix}/files/download/${cleanPath}`;
  }

  return trimmed;
}
