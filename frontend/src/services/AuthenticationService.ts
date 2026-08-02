import { apiClient, setAccessToken } from '@/lib/api-client';
import axios from 'axios';

export interface AuthResponse {
  requireMfa?: boolean;
  mfaToken?: string;
  accessToken?: string;
  refreshToken?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: string;
  permissions: string[];
  tenantId: string;
}

export class AuthenticationService {
  static async login(email: string, pass: string): Promise<AuthResponse> {
    const response = await apiClient.post('/auth/login', { email, password: pass });
    return response.data;
  }

  static async verifyMfa(mfaToken: string, code: string): Promise<{ accessToken: string; refreshToken: string }> {
    const response = await axios.post(
      `${apiClient.defaults.baseURL}/auth/mfa/verify`,
      { code },
      {
        headers: {
          Authorization: `Bearer ${mfaToken}`,
        },
      }
    );
    return response.data;
  }

  static async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  }

  static async getProfile(): Promise<UserProfile> {
    const response = await apiClient.get('/auth/me');
    return response.data;
  }
}
