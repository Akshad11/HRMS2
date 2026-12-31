import axios, {
  AxiosError,
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';

// ============================================================================
// Storage Keys & Constants
// ============================================================================

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'rostryx-access-token',
  REFRESH_TOKEN: 'rostryx-refresh-token',
  TENANT_ID: 'rostryx-selected-tenant-id',
} as const;

export const PUBLIC_ENDPOINTS: (string | RegExp)[] = [
  /\/auth\/login$/i,
  /\/auth\/refresh$/i,
  /\/auth\/register$/i,
  /\/auth\/forgot-password$/i,
  /\/auth\/reset-password$/i,
  /\/auth\/verify-email$/i,
  /\/public\//i,
  /\/health$/i,
];

// ============================================================================
// In-Memory Storage & State (Protection against XSS)
// ============================================================================

let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;
let memoryTenantId: string | null = null;

export const setAccessToken = (token: string | null): void => {
  memoryAccessToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, token);
    } else {
      localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    }
  }
};

export const getAccessToken = (): string | null => {
  if (memoryAccessToken && memoryAccessToken !== 'null' && memoryAccessToken !== 'undefined') {
    return memoryAccessToken;
  }
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    if (stored && stored !== 'null' && stored !== 'undefined') {
      memoryAccessToken = stored;
      return stored;
    }
  }
  return null;
};

export const setRefreshToken = (token: string | null): void => {
  memoryRefreshToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, token);
    } else {
      localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    }
  }
};

export const getRefreshToken = (): string | null => {
  if (memoryRefreshToken && memoryRefreshToken !== 'null' && memoryRefreshToken !== 'undefined') {
    return memoryRefreshToken;
  }
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    if (stored && stored !== 'null' && stored !== 'undefined') {
      memoryRefreshToken = stored;
      return stored;
    }
  }
  return null;
};

export const setTenantId = (tenantId: string | null): void => {
  memoryTenantId = tenantId;
  if (typeof window !== 'undefined') {
    if (tenantId) {
      localStorage.setItem(STORAGE_KEYS.TENANT_ID, tenantId);
    } else {
      localStorage.removeItem(STORAGE_KEYS.TENANT_ID);
    }
  }
};

export const getTenantId = (): string | null => {
  if (memoryTenantId && memoryTenantId !== 'null' && memoryTenantId !== 'undefined') {
    return memoryTenantId;
  }
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(STORAGE_KEYS.TENANT_ID);
    if (stored && stored !== 'null' && stored !== 'undefined') {
      memoryTenantId = stored;
      return stored;
    }
  }
  return null;
};

export const clearCredentials = (): void => {
  memoryAccessToken = null;
  memoryRefreshToken = null;
  memoryTenantId = null;
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.TENANT_ID);
  }
};

// ============================================================================
// CSRF Helper
// ============================================================================

function getCsrfTokenFromCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(^| )XSRF-TOKEN=([^;]+)'));
  return match ? decodeURIComponent(match[2]) : null;
}

// ============================================================================
// Dynamic Base URL Resolution
// ============================================================================

/**
 * Resolves the API base URL dynamically:
 * - Browser: '/api/v1' (routed via Next.js proxy rewrites to eliminate CORS preflights)
 * - Server-side / SSR: BACKEND_INTERNAL_URL/api/v1 (default: http://localhost:5000/api/v1)
 */
export function getDynamicBaseUrl(): string {
  if (typeof window !== 'undefined') {
    return '/api/v1';
  }

  const backendUrl = process.env.BACKEND_INTERNAL_URL || 'http://localhost:5000';
  const cleanUrl = backendUrl.replace(/\/+$/, '');
  return cleanUrl.endsWith('/api/v1') ? cleanUrl : `${cleanUrl}/api/v1`;
}

// ============================================================================
// JWT Client-Side Decoding & Expiry Verification
// ============================================================================

export interface JwtPayload {
  exp?: number;
  iat?: number;
  sub?: string;
  [key: string]: any;
}

/**
 * Decodes the JWT payload safely across both browser and server environments.
 */
export function decodeJwt(token: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;

    let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) {
      base64 += '=';
    }

    const jsonString =
      typeof window !== 'undefined'
        ? decodeURIComponent(
            atob(base64)
              .split('')
              .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
              .join('')
          )
        : Buffer.from(base64, 'base64').toString('utf8');

    return JSON.parse(jsonString) as JwtPayload;
  } catch {
    return null;
  }
}

/**
 * Checks if the JWT access token is expired or will expire within the given threshold in seconds.
 * Default threshold is 30 seconds.
 */
export function isTokenExpiringSoon(token: string | null, thresholdSeconds: number = 30): boolean {
  if (!token) return true;
  const payload = decodeJwt(token);
  if (!payload || typeof payload.exp !== 'number') {
    return false;
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  return payload.exp - nowSeconds < thresholdSeconds;
}

/**
 * Determines whether an endpoint URL is considered public / login.
 */
export function isPublicEndpoint(url?: string): boolean {
  if (!url) return false;
  const cleanUrl = url.split('?')[0].replace(/\/+$/, '');
  return PUBLIC_ENDPOINTS.some((endpoint) =>
    typeof endpoint === 'string'
      ? cleanUrl.endsWith(endpoint) || cleanUrl === endpoint
      : endpoint.test(cleanUrl)
  );
}

// ============================================================================
// Expiry Notification Listeners (onAuthExpired)
// ============================================================================

export type AuthExpiredListener = () => void;
const authExpiredListeners = new Set<AuthExpiredListener>();

/**
 * Register a listener invoked whenever token refresh fails or session expires.
 * Returns an unsubscription callback.
 */
export function onAuthExpired(listener: AuthExpiredListener): () => void {
  authExpiredListeners.add(listener);
  return () => {
    authExpiredListeners.delete(listener);
  };
}

export function notifyAuthExpired(): void {
  clearCredentials();

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('auth-expired'));
    window.dispatchEvent(new Event('auth-logout-event'));
  }

  authExpiredListeners.forEach((listener) => {
    try {
      listener();
    } catch (err) {
      console.error('[API Client] Error in onAuthExpired listener:', err);
    }
  });
}

// ============================================================================
// Concurrency Lock: Single Shared In-Flight Refresh Promise
// ============================================================================

let inFlightRefreshPromise: Promise<string> | null = null;

/**
 * Refreshes tokens using a single shared in-flight promise to prevent
 * parallel refresh stampedes.
 */
export async function executeTokenRefresh(): Promise<string> {
  if (inFlightRefreshPromise) {
    return inFlightRefreshPromise;
  }

  inFlightRefreshPromise = (async () => {
    try {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const baseURL = getDynamicBaseUrl();

      // Perform refresh with raw axios call to bypass interceptors and avoid recursion
      const response = await axios.post<{ accessToken: string; refreshToken?: string }>(
        `${baseURL}/auth/refresh`,
        {},
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${refreshToken}`,
          },
          withCredentials: true,
        }
      );

      const { accessToken: newAccessToken, refreshToken: newRefreshToken } = response.data;
      if (!newAccessToken) {
        throw new Error('Refresh response missing access token');
      }

      setAccessToken(newAccessToken);
      if (newRefreshToken) {
        setRefreshToken(newRefreshToken);
      }

      return newAccessToken;
    } catch (error) {
      notifyAuthExpired();
      throw error;
    } finally {
      inFlightRefreshPromise = null;
    }
  })();

  return inFlightRefreshPromise;
}

// ============================================================================
// Request Configuration Interface
// ============================================================================

export interface RequestOptions extends AxiosRequestConfig {
  skipAuth?: boolean;
  skipTenant?: boolean;
  _retry?: boolean;
}

// Extend Axios request config to include custom properties
declare module 'axios' {
  export interface AxiosRequestConfig {
    skipAuth?: boolean;
    skipTenant?: boolean;
    _retry?: boolean;
  }
}

// ============================================================================
// Create Base Axios Instance
// ============================================================================

export const apiClient: AxiosInstance = axios.create({
  baseURL: getDynamicBaseUrl(),
  withCredentials: true,
});

// ============================================================================
// Request Interceptor: Proactive Refresh + Automatic Headers
// ============================================================================

apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig & RequestOptions) => {
    // 1. Ensure dynamic base URL
    config.baseURL = getDynamicBaseUrl();

    // Normalize URL if it accidentally starts with '/api/v1' to avoid duplicate prefix
    if (config.url?.startsWith('/api/v1/')) {
      config.url = config.url.replace(/^\/api\/v1/, '');
    }

    const isPublic = isPublicEndpoint(config.url) || config.skipAuth;
    const isRefreshCall = config.url?.includes('/auth/refresh');

    // 2. Proactive refresh: Decode JWT and check expiration (<30s)
    if (!isPublic && !isRefreshCall) {
      const currentAccessToken = getAccessToken();
      const currentRefreshToken = getRefreshToken();

      if (currentAccessToken && currentRefreshToken && isTokenExpiringSoon(currentAccessToken, 30)) {
        try {
          const freshAccessToken = await executeTokenRefresh();
          if (config.headers) {
            config.headers.Authorization = `Bearer ${freshAccessToken}`;
          }
        } catch (refreshErr) {
          return Promise.reject(refreshErr);
        }
      }
    }

    // 3. Attach standard Content-Type unless payload is FormData
    if (config.headers) {
      if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
        delete config.headers['Content-Type'];
      } else if (!config.headers['Content-Type']) {
        config.headers['Content-Type'] = 'application/json';
      }
    }

    // 4. Attach Authorization Bearer token (skip on public endpoints)
    if (!isPublic) {
      const token = getAccessToken();
      if (token && config.headers && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }

    // 5. Attach Tenant ID (skip on public endpoints or when skipTenant is set)
    if (!isPublic && !config.skipTenant) {
      const tenantId = getTenantId();
      if (tenantId && tenantId !== 'all' && config.headers) {
        config.headers['X-Tenant-Id'] = tenantId;
      }
    }

    // 6. Attach CSRF token if cookie is available
    const csrfToken = getCsrfTokenFromCookie();
    if (csrfToken && config.headers) {
      config.headers['X-CSRF-Token'] = csrfToken;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ============================================================================
// Response Interceptor: Reactive 401 Retry + Error Normalization
// ============================================================================

apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & RequestOptions) | undefined;
    const status = error.response?.status;
    const isAuthEndpoint =
      originalRequest?.url?.includes('/auth/login') ||
      originalRequest?.url?.includes('/auth/refresh');

    // 1. Reactive 401 Retry
    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true;

      try {
        const freshAccessToken = await executeTokenRefresh();
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${freshAccessToken}`;
        }
        return apiClient(originalRequest);
      } catch (refreshErr) {
        return Promise.reject(refreshErr);
      }
    }

    // 2. Handle 403 Forbidden
    if (status === 403 && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('auth-forbidden-event'));
    }

    return Promise.reject(error);
  }
);

// ============================================================================
// Convenience Wrapper (api.get, api.post, api.patch, api.put, api.delete)
// ============================================================================

export interface ApiClientConvenience {
  get<T = any, R = AxiosResponse<T>, D = any>(url: string, config?: RequestOptions): Promise<R>;
  post<T = any, R = AxiosResponse<T>, D = any>(url: string, data?: D, config?: RequestOptions): Promise<R>;
  patch<T = any, R = AxiosResponse<T>, D = any>(url: string, data?: D, config?: RequestOptions): Promise<R>;
  put<T = any, R = AxiosResponse<T>, D = any>(url: string, data?: D, config?: RequestOptions): Promise<R>;
  delete<T = any, R = AxiosResponse<T>, D = any>(url: string, config?: RequestOptions): Promise<R>;
  request<T = any, R = AxiosResponse<T>, D = any>(config: RequestOptions): Promise<R>;

  /**
   * Helper that automatically unwraps response.data for cleaner syntax
   */
  data: {
    get<T = any>(url: string, config?: RequestOptions): Promise<T>;
    post<T = any>(url: string, data?: any, config?: RequestOptions): Promise<T>;
    patch<T = any>(url: string, data?: any, config?: RequestOptions): Promise<T>;
    put<T = any>(url: string, data?: any, config?: RequestOptions): Promise<T>;
    delete<T = any>(url: string, config?: RequestOptions): Promise<T>;
  };

  raw: AxiosInstance;
  defaults: AxiosInstance['defaults'];
  interceptors: AxiosInstance['interceptors'];
}

export const api: ApiClientConvenience = {
  get: <T = any, R = AxiosResponse<T>, D = any>(url: string, config?: RequestOptions) =>
    apiClient.get<T, R, D>(url, config) as unknown as Promise<R>,

  post: <T = any, R = AxiosResponse<T>, D = any>(url: string, data?: D, config?: RequestOptions) =>
    apiClient.post<T, R, D>(url, data, config) as unknown as Promise<R>,

  patch: <T = any, R = AxiosResponse<T>, D = any>(url: string, data?: D, config?: RequestOptions) =>
    apiClient.patch<T, R, D>(url, data, config) as unknown as Promise<R>,

  put: <T = any, R = AxiosResponse<T>, D = any>(url: string, data?: D, config?: RequestOptions) =>
    apiClient.put<T, R, D>(url, data, config) as unknown as Promise<R>,

  delete: <T = any, R = AxiosResponse<T>, D = any>(url: string, config?: RequestOptions) =>
    apiClient.delete<T, R, D>(url, config) as unknown as Promise<R>,

  request: <T = any, R = AxiosResponse<T>, D = any>(config: RequestOptions) =>
    apiClient.request<T, R, D>(config) as unknown as Promise<R>,

  data: {
    get: async <T = any>(url: string, config?: RequestOptions): Promise<T> => {
      const res = await apiClient.get<T>(url, config);
      return res.data;
    },
    post: async <T = any>(url: string, data?: any, config?: RequestOptions): Promise<T> => {
      const res = await apiClient.post<T>(url, data, config);
      return res.data;
    },
    patch: async <T = any>(url: string, data?: any, config?: RequestOptions): Promise<T> => {
      const res = await apiClient.patch<T>(url, data, config);
      return res.data;
    },
    put: async <T = any>(url: string, data?: any, config?: RequestOptions): Promise<T> => {
      const res = await apiClient.put<T>(url, data, config);
      return res.data;
    },
    delete: async <T = any>(url: string, config?: RequestOptions): Promise<T> => {
      const res = await apiClient.delete<T>(url, config);
      return res.data;
    },
  },

  raw: apiClient,
  defaults: apiClient.defaults,
  interceptors: apiClient.interceptors,
};

export default api;
