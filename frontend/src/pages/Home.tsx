import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFiles } from '../contexts/FileContext';
import { useAuth } from '../contexts/AuthContext';
import { FileItem } from '../types';
import FileUpload from '../components/FileUpload';
import FileList from '../components/FileList';
import { BarChart3, HardDrive, Upload, Files } from 'lucide-react';

const Home: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { loadFiles, loadFileStats, fileStats, setCurrentFile } = useFiles();

  useEffect(() => {
    // Load files and stats when component mounts
    loadFiles();
    loadFileStats();
  }, []);

  const handleUploadComplete = () => {
    // Reload files after successful upload
    loadFiles();
    loadFileStats();
  };

  const handleFilePreview = (file: FileItem) => {
    // Navigate to preview page
    navigate(`/file/${file.id}`);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Welcome back, {user?.username}!
            </h1>
            <p className="text-gray-600 mt-1">
              Manage your files and documents in one place
            </p>
          </div>
          <div className="hidden sm:block">
            <Files className="h-12 w-12 text-primary-600" />
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      {fileStats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Total Files */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Files className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Files</p>
                <p className="text-2xl font-bold text-gray-900">{fileStats.total_files}</p>
              </div>
            </div>
          </div>

          {/* Storage Used */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <HardDrive className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Storage Used</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatFileSize(fileStats.total_size)}
                </p>
              </div>
            </div>
          </div>

          {/* File Types */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <BarChart3 className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">File Types</p>
                <p className="text-2xl font-bold text-gray-900">
                  {Object.keys(fileStats.file_types).length}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* File Upload Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center mb-4">
          <Upload className="h-5 w-5 text-gray-400 mr-2" />
          <h2 className="text-lg font-semibold text-gray-900">Upload Files</h2>
        </div>
        <FileUpload onUploadComplete={handleUploadComplete} />
      </div>

      {/* Recent Files or File Types Breakdown */}
      {fileStats && fileStats.recent_uploads.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Uploads */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Uploads</h3>
            <div className="space-y-3">
              {fileStats.recent_uploads.slice(0, 5).map((file) => (
                <div key={file.id} className="flex items-center justify-between py-2">
                  <div className="flex items-center space-x-3">
                    <div className="flex-shrink-0">
                      {file.is_image ? (
                        <div className="w-8 h-8 bg-green-100 rounded flex items-center justify-center">
                          <span className="text-green-600 text-xs font-medium">IMG</span>
                        </div>
                      ) : file.is_text ? (
                        <div className="w-8 h-8 bg-blue-100 rounded flex items-center justify-center">
                          <span className="text-blue-600 text-xs font-medium">TXT</span>
                        </div>
                      ) : (
                        <div className="w-8 h-8 bg-gray-100 rounded flex items-center justify-center">
                          <span className="text-gray-600 text-xs font-medium">DOC</span>
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {file.original_filename}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatFileSize(file.file_size)}
                      </p>
                    </div>
                  </div>
                  <div className="text-xs text-gray-400">
                    {new Date(file.upload_date).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* File Types Breakdown */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">File Types</h3>
            <div className="space-y-3">
              {Object.entries(fileStats.file_types).map(([type, count]) => (
                <div key={type} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-primary-500 rounded-full"></div>
                    <span className="text-sm font-medium text-gray-900">
                      {type.toUpperCase()}
                    </span>
                  </div>
                  <span className="text-sm text-gray-500">{count} files</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* All Files Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center mb-6">
          <Files className="h-5 w-5 text-gray-400 mr-2" />
          <h2 className="text-lg font-semibold text-gray-900">All Files</h2>
        </div>
        <FileList onFilePreview={handleFilePreview} />
      </div>
    </div>
  );
};

export default Home;