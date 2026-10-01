import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

// Access token held in memory for XSS protection
let memoryAccessToken: string | null = null;

export const setAccessToken = (token: string | null) => {
  memoryAccessToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      localStorage.setItem('aegis-access-token', token);
    } else {
      localStorage.removeItem('aegis-access-token');
    }
  }
};

export const getAccessToken = () => {
  if (memoryAccessToken && memoryAccessToken !== 'null' && memoryAccessToken !== 'undefined') return memoryAccessToken;
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('aegis-access-token');
    if (stored && stored !== 'null' && stored !== 'undefined') {
      memoryAccessToken = stored;
      return stored;
    }
  }
  return null;
};

/**
 * Extracts CSRF token from document cookies if present
 */
function getCsrfTokenFromCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(^| )XSRF-TOKEN=([^;]+)'));
  return match ? decodeURIComponent(match[2]) : null;
}

/**
 * Dynamically resolves the API base URL.
 * Automatically adapts based on client window hostname or configured environment variable.
 */
export function getDynamicBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  if (typeof window !== 'undefined') {
    const { protocol, hostname, port } = window.location;
    // When accessed through Docker frontend port 30003, route API requests to backend port 30004
    if (port === '30003') {
      return `${protocol}//${hostname}:30004/api/v1`;
    }
    // When accessed through standard local dev port 3000, route API requests to backend port 5000
    if (port === '3000') {
      return `${protocol}//${hostname}:5000/api/v1`;
    }
    // General fallback using current host with port 30004
    return `${protocol}//${hostname}:30004/api/v1`;
  }
  return 'http://localhost:30004/api/v1';
}

// Create axios client
export const apiClient = axios.create({
  baseURL: getDynamicBaseUrl(),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Queue to hold failed requests during token refresh
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: unknown) => void;
  reject: (reason: unknown) => void;
}> = [];

const processQueue = (error: Error | null, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Request Interceptor: Attach authorization, tenant headers, CSRF token, and dynamic LAN IP baseURL
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // 1. Dynamic baseURL resolution for mobile Wi-Fi access
    config.baseURL = getDynamicBaseUrl();

    // 2. Attach memory access token
    const token = getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // 3. Attach CSRF protection header if available
    const csrfToken = getCsrfTokenFromCookie();
    if (csrfToken && config.headers) {
      config.headers['X-CSRF-Token'] = csrfToken;
    }

    // 4. Attach tenant isolation header if selected
    const currentTenant = typeof window !== 'undefined' ? localStorage.getItem('aegis-selected-tenant-id') : null;
    if (currentTenant && config.headers && currentTenant !== 'all') {
      config.headers['X-Tenant-Id'] = currentTenant;
    }

    // Detailed Request Logger
    if (process.env.NODE_ENV === 'development') {
      console.log(
        `[API Outgoing Request] ${config.method?.toUpperCase()} ${config.baseURL}${config.url} | Auth Header: ${token ? 'Bearer Token Attached' : 'MISSING (Unauthenticated)'}`
      );
    }

    return config;
  },
  (error) => {
    console.error('[API Request Error]', error);
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle 401 token refresh and 403 forbidden redirects with enhanced logging
apiClient.interceptors.response.use(
  (response) => {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[API Response ${response.status}] ${response.config.method?.toUpperCase()} ${response.config.url}`);
    }
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const status = error.response?.status;
    const responseData: any = error.response?.data || {};

    // Clean & Sanitize Error Message
    let rawMsg = typeof responseData.message === 'string' ? responseData.message : error.message || '';
    if (rawMsg.includes('findFirst') || rawMsg.includes('Inconsistent column data') || rawMsg.includes('UUID')) {
      rawMsg = 'Requested resource unavailable or invalid ID format.';
      if (responseData && typeof responseData === 'object') {
        responseData.message = rawMsg;
      }
    }

    if (process.env.NODE_ENV === 'development') {
      console.warn(`[API ${status || 'ERR'}] ${originalRequest?.method?.toUpperCase()} ${originalRequest?.url}: ${rawMsg}`);
    }

    // Handle 403 Forbidden (Permission Denied)
    if (status === 403) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('auth-forbidden-event'));
      }
      return Promise.reject(error);
    }

    // Prevent infinite loops on auth endpoints
    if (originalRequest?.url?.includes('/auth/login') || originalRequest?.url?.includes('/auth/refresh')) {
      if (status === 401 && originalRequest?.url?.includes('/auth/refresh')) {
        handleGlobalLogout();
      }
      return Promise.reject(error);
    }

    // Handle 401 Unauthorized (Expired or invalid token)
    if (status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return apiClient(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = typeof window !== 'undefined' ? localStorage.getItem('aegis-refresh-token') : null;

      if (!refreshToken) {
        isRefreshing = false;
        console.warn('⚠️ [API Auth Recovery Failed] No refresh token in localStorage. Redirecting to login.');
        processQueue(new Error('No refresh token available'), null);
        handleGlobalLogout();
        return Promise.reject(error);
      }

      try {
        console.log('🔄 [API Auth Auto-Refresh] Attempting session token refresh...');
        const response = await axios.post(
          `${apiClient.defaults.baseURL}/auth/refresh`,
          {},
          {
            headers: {
              Authorization: `Bearer ${refreshToken}`,
            },
            withCredentials: true,
          }
        );

        const { accessToken: newAccessToken, refreshToken: newRefreshToken } = response.data;

        setAccessToken(newAccessToken);
        if (typeof window !== 'undefined') {
          localStorage.setItem('aegis-refresh-token', newRefreshToken);
        }

        console.log('✅ [API Auth Auto-Refresh] Access token refreshed successfully. Retrying original request.');
        processQueue(null, newAccessToken);
        isRefreshing = false;

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }
        return apiClient(originalRequest);
      } catch (refreshError) {
        console.error('❌ [API Auth Auto-Refresh] Refresh token expired or rejected. Triggering global logout.', refreshError);
        processQueue(refreshError as Error, null);
        isRefreshing = false;
        handleGlobalLogout();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Helper to clear session state and redirect to login
function handleGlobalLogout() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('aegis-refresh-token');
    localStorage.removeItem('aegis-selected-tenant-id');
    window.dispatchEvent(new Event('auth-logout-event'));
    const path = window.location.pathname;
    const isPublic =
      path === '/login' ||
      path === '/admin/login' ||
      path === '/super-login' ||
      path === '/login-admin';
    if (!isPublic) {
      if (path.startsWith('/company')) {
        window.location.href = '/admin/login';
      } else if (path.startsWith('/portal')) {
        window.location.href = '/login';
      } else {
        window.location.href = '/super-login';
      }
    }
  }
}
