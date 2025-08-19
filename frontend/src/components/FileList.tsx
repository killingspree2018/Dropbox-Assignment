import React, { useState } from 'react';
import { useFiles } from '../contexts/FileContext';
import { FileItem } from '../types';
import {
  Download,
  Trash2,
  Eye,
  Search,
  Filter,
  Grid,
  List,
  Calendar,
  FileText,
  Image,
  File as FileIcon,
  Archive
} from 'lucide-react';
import LoadingSpinner from './LoadingSpinner';

interface FileListProps {
  onFilePreview?: (file: FileItem) => void;
}

const FileList: React.FC<FileListProps> = ({ onFilePreview }) => {
  const {
    files,
    isLoading,
    downloadFile,
    deleteFile,
    viewMode,
    setViewMode,
    filters,
    setFilters,
    loadFiles,
    pagination
  } = useFiles();

  const [searchQuery, setSearchQuery] = useState(filters.search || '');
  const [selectedFileType, setSelectedFileType] = useState(filters.file_type || '');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const newFilters = { ...filters, search: searchQuery, page: 1 };
    setFilters(newFilters);
    loadFiles(newFilters);
  };

  const handleFileTypeFilter = (fileType: string) => {
    setSelectedFileType(fileType);
    const newFilters = { ...filters, file_type: fileType || undefined, page: 1 };
    setFilters(newFilters);
    loadFiles(newFilters);
  };

  const handleSort = (sortBy: string) => {
    const newOrder: 'asc' | 'desc' = filters.sort_by === sortBy && filters.sort_order === 'desc' ? 'asc' : 'desc';
    const newFilters = { ...filters, sort_by: sortBy as any, sort_order: newOrder, page: 1 };
    setFilters(newFilters);
    loadFiles(newFilters);
  };

  const handlePageChange = (page: number) => {
    setFilters({ ...filters, page });
  };

  const handleDownload = async (file: FileItem) => {
    try {
      await downloadFile(file.id, file.original_filename);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  const handleDelete = async (file: FileItem) => {
    if (window.confirm(`Are you sure you want to delete "${file.original_filename}"?`)) {
      try {
        await deleteFile(file.id);
      } catch (error) {
        console.error('Delete failed:', error);
      }
    }
  };

  const getFileIcon = (file: FileItem) => {
    if (file.is_image) return <Image className="h-5 w-5 text-green-500" />;
    if (file.is_text) return <FileText className="h-5 w-5 text-blue-500" />;
    if (file.is_document) return <FileIcon className="h-5 w-5 text-red-500" />;
    return <Archive className="h-5 w-5 text-gray-500" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const fileTypes = ['txt', 'json', 'jpg', 'jpeg', 'png', 'pdf', 'doc', 'docx'];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <form onSubmit={handleSearch} className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search files..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input pl-10"
              />
            </div>
          </form>

          {/* File Type Filter */}
          <div className="flex items-center space-x-2">
            <Filter className="h-4 w-4 text-gray-400" />
            <select
              value={selectedFileType}
              onChange={(e) => handleFileTypeFilter(e.target.value)}
              className="input min-w-32"
            >
              <option value="">All Types</option>
              {fileTypes.map(type => (
                <option key={type} value={type}>{type.toUpperCase()}</option>
              ))}
            </select>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center space-x-1 bg-gray-100 rounded-md p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded ${viewMode === 'grid' ? 'bg-white shadow-sm' : ''}`}
            >
              <Grid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded ${viewMode === 'list' ? 'bg-white shadow-sm' : ''}`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Files Count and Sort */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          {pagination.total} files found
        </p>
        
        <div className="flex items-center space-x-4">
          <span className="text-sm text-gray-500">Sort by:</span>
          <button
            onClick={() => handleSort('filename')}
            className={`text-sm ${filters.sort_by === 'filename' ? 'text-primary-600 font-medium' : 'text-gray-600'}`}
          >
            Name {filters.sort_by === 'filename' && (filters.sort_order === 'desc' ? '↓' : '↑')}
          </button>
          <button
            onClick={() => handleSort('upload_date')}
            className={`text-sm ${filters.sort_by === 'upload_date' ? 'text-primary-600 font-medium' : 'text-gray-600'}`}
          >
            Date {filters.sort_by === 'upload_date' && (filters.sort_order === 'desc' ? '↓' : '↑')}
          </button>
          <button
            onClick={() => handleSort('file_size')}
            className={`text-sm ${filters.sort_by === 'file_size' ? 'text-primary-600 font-medium' : 'text-gray-600'}`}
          >
            Size {filters.sort_by === 'file_size' && (filters.sort_order === 'desc' ? '↓' : '↑')}
          </button>
        </div>
      </div>

      {/* Files Grid/List */}
      {files.length === 0 ? (
        <div className="text-center py-12">
          <FileIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No files found</h3>
          <p className="text-gray-500">
            {filters.search || filters.file_type 
              ? 'Try adjusting your search or filters' 
              : 'Upload your first file to get started'
            }
          </p>
        </div>
      ) : (
        <>
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {files.map((file) => (
                <div key={file.id} className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    {getFileIcon(file)}
                    <div className="flex space-x-1">
                      {(file.is_text || file.is_image) && (
                        <button
                          onClick={() => onFilePreview?.(file)}
                          className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                          title="Preview"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDownload(file)}
                        className="p-1 text-gray-400 hover:text-green-600 transition-colors"
                        title="Download"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(file)}
                        className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  
                  <h3 className="font-medium text-gray-900 truncate mb-1" title={file.original_filename}>
                    {file.original_filename}
                  </h3>
                  
                  <div className="text-sm text-gray-500 space-y-1">
                    <p>{formatFileSize(file.file_size)}</p>
                    <p>{formatDate(file.upload_date)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Size
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Modified
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {files.map((file) => (
                    <tr key={file.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {getFileIcon(file)}
                          <span className="ml-3 text-sm font-medium text-gray-900 truncate">
                            {file.original_filename}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatFileSize(file.file_size)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(file.upload_date)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end space-x-2">
                          {(file.is_text || file.is_image) && (
                            <button
                              onClick={() => onFilePreview?.(file)}
                              className="text-blue-600 hover:text-blue-900"
                              title="Preview"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleDownload(file)}
                            className="text-green-600 hover:text-green-900"
                            title="Download"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(file)}
                            className="text-red-600 hover:text-red-900"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {pagination.total_pages > 1 && (
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">
                Showing {((pagination.page - 1) * pagination.per_page) + 1} to{' '}
                {Math.min(pagination.page * pagination.per_page, pagination.total)} of{' '}
                {pagination.total} results
              </div>
              
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page <= 1}
                  className="btn-outline btn-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                
                {Array.from({ length: Math.min(5, pagination.total_pages) }, (_, i) => {
                  const page = i + 1;
                  return (
                    <button
                      key={page}
                      onClick={() => handlePageChange(page)}
                      className={`btn-sm ${
                        page === pagination.page ? 'btn-primary' : 'btn-outline'
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}
                
                <button
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page >= pagination.total_pages}
                  className="btn-outline btn-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default FileList;