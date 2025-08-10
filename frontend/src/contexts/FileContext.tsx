import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { FileItem, FileList, FileFilter, FileStats, UploadProgress, ViewMode } from '../types';
import apiService from '../services/api';
import toast from 'react-hot-toast';

interface FileState {
  files: FileItem[];
  currentFile: FileItem | null;
  fileStats: FileStats | null;
  isLoading: boolean;
  isUploading: boolean;
  uploadProgress: UploadProgress[];
  error: string | null;
  filters: FileFilter;
  viewMode: ViewMode;
  pagination: {
    total: number;
    page: number;
    per_page: number;
    total_pages: number;
  };
}

type FileAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_UPLOADING'; payload: boolean }
  | { type: 'SET_FILES'; payload: FileList }
  | { type: 'ADD_FILE'; payload: FileItem }
  | { type: 'UPDATE_FILE'; payload: FileItem }
  | { type: 'REMOVE_FILE'; payload: number }
  | { type: 'SET_CURRENT_FILE'; payload: FileItem | null }
  | { type: 'SET_FILE_STATS'; payload: FileStats }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_FILTERS'; payload: Partial<FileFilter> }
  | { type: 'SET_VIEW_MODE'; payload: ViewMode }
  | { type: 'SET_UPLOAD_PROGRESS'; payload: UploadProgress[] }
  | { type: 'UPDATE_UPLOAD_PROGRESS'; payload: { index: number; progress: Partial<UploadProgress> } };

interface FileContextType extends FileState {
  // File operations
  loadFiles: (filters?: Partial<FileFilter>) => Promise<void>;
  uploadFile: (file: File) => Promise<void>;
  uploadMultipleFiles: (files: File[]) => Promise<void>;
  downloadFile: (fileId: number, filename: string) => Promise<void>;
  deleteFile: (fileId: number) => Promise<void>;
  previewFile: (fileId: number) => Promise<any>;
  
  // State management
  setCurrentFile: (file: FileItem | null) => void;
  setFilters: (filters: Partial<FileFilter>) => void;
  setViewMode: (mode: ViewMode) => void;
  clearError: () => void;
  
  // Stats
  loadFileStats: () => Promise<void>;
  
  // Search
  searchFiles: (query: string) => Promise<FileItem[]>;
}

const FileContext = createContext<FileContextType | undefined>(undefined);

const fileReducer = (state: FileState, action: FileAction): FileState => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    
    case 'SET_UPLOADING':
      return { ...state, isUploading: action.payload };
    
    case 'SET_FILES':
      return {
        ...state,
        files: action.payload.files,
        pagination: {
          total: action.payload.total,
          page: action.payload.page,
          per_page: action.payload.per_page,
          total_pages: action.payload.total_pages,
        },
        isLoading: false,
        error: null,
      };
    
    case 'ADD_FILE':
      return {
        ...state,
        files: [action.payload, ...state.files],
        pagination: {
          ...state.pagination,
          total: state.pagination.total + 1,
        },
      };
    
    case 'UPDATE_FILE':
      return {
        ...state,
        files: state.files.map(file => 
          file.id === action.payload.id ? action.payload : file
        ),
        currentFile: state.currentFile?.id === action.payload.id ? action.payload : state.currentFile,
      };
    
    case 'REMOVE_FILE':
      return {
        ...state,
        files: state.files.filter(file => file.id !== action.payload),
        currentFile: state.currentFile?.id === action.payload ? null : state.currentFile,
        pagination: {
          ...state.pagination,
          total: Math.max(0, state.pagination.total - 1),
        },
      };
    
    case 'SET_CURRENT_FILE':
      return { ...state, currentFile: action.payload };
    
    case 'SET_FILE_STATS':
      return { ...state, fileStats: action.payload };
    
    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false };
    
    case 'SET_FILTERS':
      return {
        ...state,
        filters: { ...state.filters, ...action.payload },
      };
    
    case 'SET_VIEW_MODE':
      return { ...state, viewMode: action.payload };
    
    case 'SET_UPLOAD_PROGRESS':
      return { ...state, uploadProgress: action.payload };
    
    case 'UPDATE_UPLOAD_PROGRESS':
      return {
        ...state,
        uploadProgress: state.uploadProgress.map((progress, index) =>
          index === action.payload.index
            ? { ...progress, ...action.payload.progress }
            : progress
        ),
      };
    
    default:
      return state;
  }
};

const initialState: FileState = {
  files: [],
  currentFile: null,
  fileStats: null,
  isLoading: false,
  isUploading: false,
  uploadProgress: [],
  error: null,
  filters: {
    page: 1,
    per_page: 20,
    sort_by: 'upload_date',
    sort_order: 'desc',
  },
  viewMode: 'grid',
  pagination: {
    total: 0,
    page: 1,
    per_page: 20,
    total_pages: 0,
  },
};

interface FileProviderProps {
  children: ReactNode;
}

export const FileProvider: React.FC<FileProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(fileReducer, initialState);

  const loadFiles = async (filters?: Partial<FileFilter>) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      const finalFilters = { ...state.filters, ...filters };
      dispatch({ type: 'SET_FILTERS', payload: finalFilters });
      
      const fileList = await apiService.getFiles(finalFilters);
      dispatch({ type: 'SET_FILES', payload: fileList });
      
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Failed to load files';
      dispatch({ type: 'SET_ERROR', payload: errorMessage });
      toast.error(errorMessage);
    }
  };

  const uploadFile = async (file: File) => {
    try {
      dispatch({ type: 'SET_UPLOADING', payload: true });
      
      // Initialize upload progress
      const uploadProgress: UploadProgress = {
        file,
        progress: 0,
        status: 'uploading',
      };
      dispatch({ type: 'SET_UPLOAD_PROGRESS', payload: [uploadProgress] });

      const uploadedFile = await apiService.uploadFile(file, (progress) => {
        dispatch({
          type: 'UPDATE_UPLOAD_PROGRESS',
          payload: { index: 0, progress: { progress } },
        });
      });

      // Update progress to completed
      dispatch({
        type: 'UPDATE_UPLOAD_PROGRESS',
        payload: { index: 0, progress: { status: 'completed', progress: 100 } },
      });

      dispatch({ type: 'ADD_FILE', payload: uploadedFile });
      toast.success('File uploaded successfully!');

      // Clear upload progress after a delay
      setTimeout(() => {
        dispatch({ type: 'SET_UPLOAD_PROGRESS', payload: [] });
      }, 2000);

    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Upload failed';
      
      dispatch({
        type: 'UPDATE_UPLOAD_PROGRESS',
        payload: { index: 0, progress: { status: 'error', error: errorMessage } },
      });
      
      toast.error(errorMessage);
    } finally {
      dispatch({ type: 'SET_UPLOADING', payload: false });
    }
  };

  const uploadMultipleFiles = async (files: File[]) => {
    try {
      dispatch({ type: 'SET_UPLOADING', payload: true });
      
      // Initialize upload progress for all files
      const uploadProgress: UploadProgress[] = files.map(file => ({
        file,
        progress: 0,
        status: 'uploading',
      }));
      dispatch({ type: 'SET_UPLOAD_PROGRESS', payload: uploadProgress });

      const uploadedFiles = await apiService.uploadMultipleFiles(files, (fileIndex, progress) => {
        dispatch({
          type: 'UPDATE_UPLOAD_PROGRESS',
          payload: { index: fileIndex, progress: { progress } },
        });
      });

      // Update all to completed
      uploadProgress.forEach((_, index) => {
        dispatch({
          type: 'UPDATE_UPLOAD_PROGRESS',
          payload: { index, progress: { status: 'completed', progress: 100 } },
        });
      });

      // Add all uploaded files
      uploadedFiles.forEach(file => {
        dispatch({ type: 'ADD_FILE', payload: file });
      });

      toast.success(`${uploadedFiles.length} files uploaded successfully!`);

      // Clear upload progress after a delay
      setTimeout(() => {
        dispatch({ type: 'SET_UPLOAD_PROGRESS', payload: [] });
      }, 2000);

    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Upload failed';
      toast.error(errorMessage);
    } finally {
      dispatch({ type: 'SET_UPLOADING', payload: false });
    }
  };

  const downloadFile = async (fileId: number, filename: string) => {
    try {
      const blob = await apiService.downloadFile(fileId);
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      window.URL.revokeObjectURL(url);
      document.body.removeChild(link);
      
      toast.success('File downloaded successfully!');
      
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Download failed';
      toast.error(errorMessage);
    }
  };

  const deleteFile = async (fileId: number) => {
    try {
      await apiService.deleteFile(fileId);
      dispatch({ type: 'REMOVE_FILE', payload: fileId });
      toast.success('File deleted successfully!');
      
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Delete failed';
      toast.error(errorMessage);
    }
  };

  const previewFile = async (fileId: number) => {
    try {
      return await apiService.previewFile(fileId);
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Preview failed';
      toast.error(errorMessage);
      throw error;
    }
  };

  const setCurrentFile = (file: FileItem | null) => {
    dispatch({ type: 'SET_CURRENT_FILE', payload: file });
  };

  const setFilters = (filters: Partial<FileFilter>) => {
    dispatch({ type: 'SET_FILTERS', payload: filters });
  };

  const setViewMode = (mode: ViewMode) => {
    dispatch({ type: 'SET_VIEW_MODE', payload: mode });
    localStorage.setItem('file_view_mode', mode);
  };

  const clearError = () => {
    dispatch({ type: 'SET_ERROR', payload: null });
  };

  const loadFileStats = async () => {
    try {
      const stats = await apiService.getFileStats();
      dispatch({ type: 'SET_FILE_STATS', payload: stats });
    } catch (error: any) {
      console.error('Failed to load file stats:', error);
    }
  };

  const searchFiles = async (query: string): Promise<FileItem[]> => {
    try {
      return await apiService.searchFiles(query);
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Search failed';
      toast.error(errorMessage);
      return [];
    }
  };

  const value: FileContextType = {
    ...state,
    loadFiles,
    uploadFile,
    uploadMultipleFiles,
    downloadFile,
    deleteFile,
    previewFile,
    setCurrentFile,
    setFilters,
    setViewMode,
    clearError,
    loadFileStats,
    searchFiles,
  };

  return (
    <FileContext.Provider value={value}>
      {children}
    </FileContext.Provider>
  );
};

export const useFiles = (): FileContextType => {
  const context = useContext(FileContext);
  if (context === undefined) {
    throw new Error('useFiles must be used within a FileProvider');
  }
  return context;
};

export default FileContext;