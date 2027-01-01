/**
 * Normalizes document and file URLs for seamless client-side viewing and downloading.
 * 
 * If a URL is hardcoded with localhost or 127.0.0.1 (e.g. from an older database record
 * like `http://localhost:5000/api/v1/files/download/portal-documents/...`),
 * this function transforms it to a root-relative path `/api/v1/files/download/...`.
 * 
 * In the browser, root-relative paths automatically resolve against the current origin
 * (e.g. https://hrms.payvit.in or http://<vps-ip>:30003), preventing ERR_CONNECTION_REFUSED
 * errors on live VPS deployments.
 */
export function resolveFileUrl(rawUrl?: string | null): string {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return '/downloads/sample-document.pdf';
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return '/downloads/sample-document.pdf';
  }

  // 1. Detect localhost or 127.0.0.1 download URLs
  const localhostRegex = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/api\/v1|\/api)?\/files\/download\/(.+)$/i;
  const match = trimmed.match(localhostRegex);

  if (match) {
    const relativePath = match[4].replace(/^\/+/, '');
    return `/api/v1/files/download/${relativePath}`;
  }

  // 2. If it's already a relative path starting with /
  if (trimmed.startsWith('/')) {
    return trimmed;
  }

  // 3. If it's a bare storage path (e.g. portal-documents/..., tenants/..., policies-handbooks/...)
  const knownStoragePrefixes = ['portal-documents/', 'tenants/', 'general/', 'policies-handbooks/', 'company-policies/', 'bgv/'];
  if (knownStoragePrefixes.some((p) => trimmed.startsWith(p))) {
    const cleanPath = trimmed.replace(/^\/+/, '');
    return `/api/v1/files/download/${cleanPath}`;
  }

  return trimmed;
}

/**
 * Safely triggers opening/downloading a file in a new browser tab.
 */
export function openDocumentInNewTab(rawUrl?: string | null, target: string = '_blank'): void {
  const resolved = resolveFileUrl(rawUrl);
  if (typeof window !== 'undefined') {
    window.open(resolved, target);
  }
}
