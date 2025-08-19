import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { 
  AuthResponse, 
  LoginCredentials, 
  RegisterData, 
  FileList, 
  FileItem, 
  FileStats,
  FileFilter,
  User
} from '../types';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('access_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle auth errors
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Clear token and redirect to login
          localStorage.removeItem('access_token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response: AxiosResponse<AuthResponse> = await this.api.post('/auth/login', credentials);
    return response.data;
  }

  async register(userData: RegisterData): Promise<AuthResponse> {
    const response: AxiosResponse<AuthResponse> = await this.api.post('/auth/register', userData);
    return response.data;
  }

  async getCurrentUser(): Promise<User> {
    const response: AxiosResponse<User> = await this.api.get('/auth/me');
    return response.data;
  }

  async refreshToken(): Promise<AuthResponse> {
    const response: AxiosResponse<AuthResponse> = await this.api.post('/auth/refresh');
    return response.data;
  }

  async logout(): Promise<void> {
    await this.api.post('/auth/logout');
  }

  // File endpoints
  async uploadFile(file: File, onProgress?: (progress: number) => void): Promise<FileItem> {
    const formData = new FormData();
    formData.append('file', file);

    const response: AxiosResponse<FileItem> = await this.api.post('/files/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(progress);
        }
      },
    });

    return response.data;
  }

  async uploadMultipleFiles(
    files: File[], 
    onProgress?: (fileIndex: number, progress: number) => void
  ): Promise<FileItem[]> {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });

    const response: AxiosResponse<FileItem[]> = await this.api.post('/files/upload-multiple', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          // For multiple files, we'll use a general progress indicator
          onProgress(0, progress);
        }
      },
    });

    return response.data;
  }

  async getFiles(filters: Partial<FileFilter> = {}): Promise<FileList> {
    const params = new URLSearchParams();
    
    if (filters.file_type) params.append('file_type', filters.file_type);
    if (filters.search) params.append('search', filters.search);
    if (filters.page) params.append('page', filters.page.toString());
    if (filters.per_page) params.append('per_page', filters.per_page.toString());
    if (filters.sort_by) params.append('sort_by', filters.sort_by);
    if (filters.sort_order) params.append('sort_order', filters.sort_order);

    const response: AxiosResponse<FileList> = await this.api.get(`/files?${params.toString()}`);
    return response.data;
  }

  async getFile(fileId: number): Promise<FileItem> {
    const response: AxiosResponse<FileItem> = await this.api.get(`/files/${fileId}`);
    return response.data;
  }

  async downloadFile(fileId: number): Promise<Blob> {
    const response: AxiosResponse<Blob> = await this.api.get(`/files/${fileId}/download`, {
      responseType: 'blob',
    });
    return response.data;
  }

  async previewFile(fileId: number): Promise<any> {
    const response = await this.api.get(`/files/${fileId}/preview`, {
      responseType: 'blob'
    });
    return response.data;
  }

  async deleteFile(fileId: number): Promise<void> {
    await this.api.delete(`/files/${fileId}`);
  }

  async getFileStats(): Promise<FileStats> {
    const response: AxiosResponse<FileStats> = await this.api.get('/files/stats');
    return response.data;
  }

  async searchFiles(query: string, limit: number = 20): Promise<FileItem[]> {
    const response: AxiosResponse<FileItem[]> = await this.api.get(`/files/search/${encodeURIComponent(query)}?limit=${limit}`);
    return response.data;
  }

  async getFilesByType(fileType: string): Promise<FileItem[]> {
    const response: AxiosResponse<FileItem[]> = await this.api.get(`/files/type/${fileType}`);
    return response.data;
  }

  // Utility methods
  getFileDownloadUrl(fileId: number): string {
    const token = localStorage.getItem('access_token');
    return `${this.api.defaults.baseURL}/files/${fileId}/download?token=${token}`;
  }

  getFilePreviewUrl(fileId: number): string {
    const token = localStorage.getItem('access_token');
    return `${this.api.defaults.baseURL}/files/${fileId}/preview?token=${token}`;
  }

  // Health check
  async healthCheck(): Promise<any> {
    const response = await this.api.get('/health');
    return response.data;
  }
}

export const apiService = new ApiService();
export default apiService;