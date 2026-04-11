import axios, { AxiosInstance } from 'axios';
import { getAPIBaseURL } from './config';

class RPApi {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      withCredentials: true,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  private base() {
    return `${getAPIBaseURL()}/api/v1`;
  }

  getToken(): string | null {
    return localStorage.getItem('auth_token');
  }

  private setToken(token: string) {
    localStorage.setItem('auth_token', token);
  }

  private authHeaders() {
    const token = this.getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  async getCurrentUser() {
    try {
      const res = await this.client.get(`${this.base()}/auth/me`, {
        headers: this.authHeaders(),
      });
      return res.data;
    } catch (error: any) {
      if (error.response?.status === 401) return null;
      throw new Error(error.response?.data?.detail || 'Failed to get user info');
    }
  }

  async loginWithCredentials(email: string, password: string) {
    try {
      const res = await this.client.post(`${this.base()}/auth/login`, { email, password });
      this.setToken(res.data.token);
      return res.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Email ou mot de passe incorrect');
    }
  }

  async register(name: string, email: string, password: string) {
    try {
      const res = await this.client.post(`${this.base()}/auth/register`, { name, email, password });
      this.setToken(res.data.token);
      return res.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Erreur lors de la création du compte');
    }
  }

  // Garde le login OIDC pour plus tard (provider externe)
  async login() {
    window.location.href = '/login';
  }

  async logout() {
    localStorage.removeItem('auth_token');
    window.location.href = '/';
  }
}

export const authApi = new RPApi();
