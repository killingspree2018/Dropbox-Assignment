export interface User {
  id: number;
  username: string;
  email: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
}

export interface FileItem {
  id: number;
  user_id: number;
  filename: string;
  original_filename: string;
  file_type: string;
  file_size: number;
  content_type: string;
  file_path: string;
  storage_type: string;
  upload_date: string;
  is_deleted: boolean;
  file_extension: string;
  is_image: boolean;
  is_text: boolean;
  is_document: boolean;
}

export interface FileList {
  files: FileItem[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
}

export interface FileStats {
  total_files: number;
  total_size: number;
  file_types: Record<string, number>;
  recent_uploads: FileItem[];
}

export interface FileFilter {
  file_type?: string;
  search?: string;
  page: number;
  per_page: number;
  sort_by: 'filename' | 'file_size' | 'upload_date' | 'file_type';
  sort_order: 'asc' | 'desc';
}

export interface ApiError {
  error: boolean;
  message: string;
  status_code: number;
}

export interface UploadProgress {
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'completed' | 'error';
  error?: string;
}

export type ViewMode = 'grid' | 'list';

export type FilePreview = {
  type: 'text';
  content: string;
} | {
  type: 'image';
  url: string;
} | {
  type: 'unsupported';
};