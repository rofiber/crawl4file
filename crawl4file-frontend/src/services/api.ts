import axios from 'axios';
import type { User, Token, Task, TaskProgress, CrawledFile, SystemSettings, TaskCreateRequest, FileTypes } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: async (email: string, password: string, username?: string): Promise<User> => {
    const response = await api.post('/api/auth/register', { email, password, username });
    return response.data;
  },

  login: async (email: string, password: string): Promise<Token> => {
    const response = await api.post('/api/auth/login/json', { email, password });
    return response.data;
  },

  getMe: async (): Promise<User> => {
    const response = await api.get('/api/auth/me');
    return response.data;
  },
};

export const tasksApi = {
  create: async (data: TaskCreateRequest): Promise<Task> => {
    const response = await api.post('/api/tasks/', data);
    return response.data;
  },

  list: async (skip = 0, limit = 100): Promise<Task[]> => {
    const response = await api.get('/api/tasks/', { params: { skip, limit } });
    return response.data;
  },

  get: async (taskId: number): Promise<Task> => {
    const response = await api.get(`/api/tasks/${taskId}`);
    return response.data;
  },

  getProgress: async (taskId: number): Promise<TaskProgress> => {
    const response = await api.get(`/api/tasks/${taskId}/progress`);
    return response.data;
  },

  getFiles: async (taskId: number, category?: string): Promise<CrawledFile[]> => {
    const response = await api.get(`/api/tasks/${taskId}/files`, { params: { category } });
    return response.data;
  },

  uploadCsv: async (taskId: number, file: File): Promise<{ message: string; path: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post(`/api/tasks/${taskId}/upload-csv`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  cancel: async (taskId: number): Promise<{ message: string }> => {
    const response = await api.post(`/api/tasks/${taskId}/cancel`);
    return response.data;
  },

  delete: async (taskId: number): Promise<{ message: string }> => {
    const response = await api.delete(`/api/tasks/${taskId}`);
    return response.data;
  },
};

export const settingsApi = {
  get: async (): Promise<SystemSettings> => {
    const response = await api.get('/api/settings/');
    return response.data;
  },

  update: async (data: Partial<SystemSettings> & { 
    smtp_password?: string; 
    google_drive_credentials?: string;
    crawl4ai_llm_api_key?: string;
  }): Promise<SystemSettings> => {
    const response = await api.put('/api/settings/', data);
    return response.data;
  },

  getFileTypes: async (): Promise<{ file_types: FileTypes }> => {
    const response = await api.get('/api/settings/file-types');
    return response.data;
  },

  testEmail: async (toEmail: string): Promise<{ message: string }> => {
    const response = await api.post('/api/settings/test-email', null, { params: { to_email: toEmail } });
    return response.data;
  },

  testGoogleDrive: async (): Promise<{ message: string; test_folder_id: string; test_folder_link: string }> => {
    const response = await api.post('/api/settings/test-google-drive');
    return response.data;
  },
};

export const filesApi = {
  downloadTemplate: (): string => {
    return `${API_BASE_URL}/api/files/template/url.csv`;
  },

  downloadFile: (fileId: number): string => {
    const token = localStorage.getItem('token');
    return `${API_BASE_URL}/api/files/download/${fileId}?token=${token}`;
  },

  browse: async (taskId: number, path = ''): Promise<{
    current_path: string;
    items: Array<{ name: string; path: string; is_directory: boolean; size: number | null }>;
  }> => {
    const response = await api.get(`/api/files/browse/${taskId}`, { params: { path } });
    return response.data;
  },
};

export default api;
