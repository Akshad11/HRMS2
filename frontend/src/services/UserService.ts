import { apiClient } from '@/lib/api-client';

export class UserService {
  static async getProfile() {
    const response = await apiClient.get('/auth/me');
    return response.data;
  }
}
