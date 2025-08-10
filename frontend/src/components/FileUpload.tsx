import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useFiles } from '../contexts/FileContext';
import { Upload, File, AlertCircle } from 'lucide-react';
import LoadingSpinner from './LoadingSpinner';
import toast from 'react-hot-toast';

interface FileUploadProps {
  onUploadComplete?: () => void;
  className?: string;
}

const FileUpload: React.FC<FileUploadProps> = ({ onUploadComplete, className }) => {
  const { uploadFile, uploadMultipleFiles, isUploading, uploadProgress } = useFiles();
  const [dragActive, setDragActive] = useState(false);

  const maxFileSize = parseInt(import.meta.env.VITE_MAX_FILE_SIZE || '50000000'); // 50MB
  const allowedTypes = ['txt', 'json', 'jpg', 'jpeg', 'png', 'pdf', 'doc', 'docx', 'xls', 'xlsx'];

  const onDrop = useCallback(async (acceptedFiles: File[], rejectedFiles: any[]) => {
    setDragActive(false);

    // Handle rejected files
    if (rejectedFiles.length > 0) {
      const errors = rejectedFiles.map(({ file, errors }) =>
        `${file.name}: ${errors.map((e: any) => e.message).join(', ')}`
      );
      console.error('Rejected files:', errors);
      
      // Show user-friendly error message
      const errorMessage = rejectedFiles.length === 1
        ? `File rejected: ${errors[0]}`
        : `${rejectedFiles.length} files were rejected. Check console for details.`;
      
      // Show toast notification
      toast.error(errorMessage);
      
      return;
    }

    if (acceptedFiles.length === 0) return;

    try {
      if (acceptedFiles.length === 1) {
        await uploadFile(acceptedFiles[0]);
      } else {
        await uploadMultipleFiles(acceptedFiles);
      }
      
      onUploadComplete?.();
    } catch (error) {
      console.error('Upload failed:', error);
    }
  }, [uploadFile, uploadMultipleFiles, onUploadComplete]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDragEnter: () => setDragActive(true),
    onDragLeave: () => setDragActive(false),
    accept: {
      'text/plain': ['.txt'],
      'application/json': ['.json'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx']
    },
    maxSize: maxFileSize,
    multiple: true
  });

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (fileName: string) => {
    return <File className="h-5 w-5" />;
  };

  return (
    <div className={className}>
      {/* Upload Progress */}
      {uploadProgress.length > 0 && (
        <div className="mb-4 space-y-2">
          {uploadProgress.map((progress, index) => (
            <div key={index} className="bg-white border border-gray-200 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  {getFileIcon(progress.file.name)}
                  <span className="text-sm font-medium text-gray-900 truncate">
                    {progress.file.name}
                  </span>
                  <span className="text-xs text-gray-500">
                    ({formatFileSize(progress.file.size)})
                  </span>
                </div>
                
                <div className="flex items-center space-x-2">
                  {progress.status === 'uploading' && (
                    <LoadingSpinner size="small" />
                  )}
                  {progress.status === 'completed' && (
                    <div className="text-green-500">✓</div>
                  )}
                  {progress.status === 'error' && (
                    <AlertCircle className="h-4 w-4 text-red-500" />
                  )}
                </div>
              </div>
              
              {/* Progress Bar */}
              <div className="progress-bar">
                <div 
                  className={`progress-fill ${
                    progress.status === 'error' ? 'bg-red-500' : 
                    progress.status === 'completed' ? 'bg-green-500' : ''
                  }`}
                  style={{ width: `${progress.progress}%` }}
                />
              </div>
              
              {progress.status === 'error' && progress.error && (
                <p className="text-xs text-red-600 mt-1">{progress.error}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Drop Zone */}
      <div
        {...getRootProps()}
        className={`
          upload-zone cursor-pointer transition-all duration-200
          ${isDragActive || dragActive ? 'upload-zone-active' : ''}
          ${isUploading ? 'pointer-events-none opacity-50' : ''}
        `}
      >
        <input {...getInputProps()} />
        
        <div className="flex flex-col items-center justify-center space-y-4">
          <div className={`
            p-3 rounded-full transition-colors duration-200
            ${isDragActive || dragActive ? 'bg-primary-100' : 'bg-gray-100'}
          `}>
            <Upload className={`
              h-8 w-8 transition-colors duration-200
              ${isDragActive || dragActive ? 'text-primary-600' : 'text-gray-400'}
            `} />
          </div>
          
          <div className="text-center">
            <p className="text-lg font-medium text-gray-900">
              {isDragActive || dragActive ? 'Drop files here' : 'Upload files'}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Drag and drop files here, or click to select files
            </p>
          </div>
          
          <div className="text-center">
            <p className="text-xs text-gray-400">
              Supported formats: {allowedTypes.join(', ').toUpperCase()}
            </p>
            <p className="text-xs text-gray-400">
              Maximum file size: {formatFileSize(maxFileSize)}
            </p>
          </div>
        </div>
      </div>

      {/* Upload Button Alternative */}
      {!isUploading && uploadProgress.length === 0 && (
        <div className="mt-4 text-center">
          <button
            onClick={() => (document.querySelector('input[type="file"]') as HTMLInputElement)?.click()}
            className="btn-primary"
            disabled={isUploading}
          >
            <Upload className="h-4 w-4 mr-2" />
            Choose Files
          </button>
        </div>
      )}
    </div>
  );
};

export default FileUpload;