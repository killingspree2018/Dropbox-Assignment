import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useFiles } from '../contexts/FileContext';
import { FileItem } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';
import { 
  ArrowLeft, 
  Download, 
  Trash2, 
  FileText, 
  Image as ImageIcon,
  File as FileIcon,
  AlertCircle
} from 'lucide-react';

const FilePreview: React.FC = () => {
  const { fileId } = useParams<{ fileId: string }>();
  const navigate = useNavigate();
  const { previewFile, downloadFile, deleteFile, files } = useFiles();
  
  const [file, setFile] = useState<FileItem | null>(null);
  const [previewContent, setPreviewContent] = useState<any>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!fileId) {
      navigate('/');
      return;
    }
    
    // Find file in current files list or fetch it
    const foundFile = files.find(f => f.id === parseInt(fileId));
    if (foundFile) {
      setFile(foundFile);
      loadPreview(foundFile);
    } else {
      setError('File not found');
      setIsLoading(false);
    }
  }, [fileId, files]);
  
  // Cleanup function to revoke object URLs when component unmounts or imagePreviewUrl changes
  useEffect(() => {
    return () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  const loadPreview = async (fileItem: FileItem) => {
    if (!fileItem.is_text && !fileItem.is_image) {
      setIsLoading(false);
      return;
    }
    
    try {
      setIsLoading(true);
      const preview = await previewFile(fileItem.id);
      
      // For images, convert binary data to data URL
      if (fileItem.is_image) {
        // For images, the preview is already a Blob, create object URL for it
        const imageUrl = URL.createObjectURL(preview);
        setImagePreviewUrl(imageUrl);
      } else {
        // For text files, set the content directly
        setPreviewContent(preview);
      }
    } catch (err) {
      setError('Failed to load file preview');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!file) return;
    
    try {
      await downloadFile(file.id, file.original_filename);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  const handleDelete = async () => {
    if (!file) return;
    
    if (window.confirm(`Are you sure you want to delete "${file.original_filename}"?`)) {
      try {
        await deleteFile(file.id);
        navigate('/');
      } catch (error) {
        console.error('Delete failed:', error);
      }
    }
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
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getFileIcon = () => {
    if (!file) return <FileIcon className="h-8 w-8 text-gray-400" />;
    
    if (file.is_image) return <ImageIcon className="h-8 w-8 text-green-500" />;
    if (file.is_text) return <FileText className="h-8 w-8 text-blue-500" />;
    return <FileIcon className="h-8 w-8 text-gray-400" />;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (error || !file) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          {error || 'File not found'}
        </h3>
        <button
          onClick={() => navigate('/')}
          className="btn-primary"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Files
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/')}
              className="btn-outline btn-sm"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </button>
            
            <div className="flex items-center space-x-3">
              {getFileIcon()}
              <div>
                <h1 className="text-xl font-semibold text-gray-900">
                  {file.original_filename}
                </h1>
                <p className="text-sm text-gray-500">
                  {formatFileSize(file.file_size)} • {formatDate(file.upload_date)}
                </p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={handleDownload}
              className="btn-outline"
            >
              <Download className="h-4 w-4 mr-2" />
              Download
            </button>
            <button
              onClick={handleDelete}
              className="btn-danger"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </button>
          </div>
        </div>
      </div>

      {/* File Preview */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        {file.is_text && previewContent?.type === 'text' ? (
          <div className="p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">File Content</h3>
            <div className="bg-gray-50 rounded-lg p-4 overflow-auto max-h-96">
              <pre className="text-sm text-gray-800 whitespace-pre-wrap font-mono">
                {previewContent.content}
              </pre>
            </div>
          </div>
        ) : file.is_image ? (
          <div className="p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Image Preview</h3>
            <div className="flex justify-center">
              <img
                src={imagePreviewUrl || ''}
                alt={file.original_filename}
                className="max-w-full max-h-96 rounded-lg shadow-sm"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  setError('Failed to load image preview');
                }}
              />
            </div>
          </div>
        ) : (
          <div className="p-6">
            <div className="text-center mb-6">
              <FileIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {file.file_type === 'xls' || file.file_type === 'xlsx'
                  ? 'Excel File Preview'
                  : 'File Preview'}
              </h3>
              <p className="text-gray-500">
                {file.file_type === 'xls' || file.file_type === 'xlsx'
                  ? 'Excel files cannot be previewed directly in the browser.'
                  : 'This file type cannot be previewed in the browser.'}
              </p>
            </div>
            
            {/* File Information */}
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <h4 className="text-md font-medium text-gray-900 mb-3">File Information</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="font-medium text-gray-500">Name:</span>
                  <span className="ml-2 text-gray-900">{file.original_filename}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-500">Type:</span>
                  <span className="ml-2 text-gray-900">{file.file_type.toUpperCase()}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-500">Size:</span>
                  <span className="ml-2 text-gray-900">{formatFileSize(file.file_size)}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-500">Uploaded:</span>
                  <span className="ml-2 text-gray-900">{formatDate(file.upload_date)}</span>
                </div>
              </div>
            </div>
            
            <div className="text-center">
              <button
                onClick={handleDownload}
                className="btn-primary"
              >
                <Download className="h-4 w-4 mr-2" />
                Download to view
              </button>
            </div>
          </div>
        )}
      </div>

      {/* File Details */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">File Details</h3>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <dt className="text-sm font-medium text-gray-500">Original Name</dt>
            <dd className="text-sm text-gray-900 mt-1">{file.original_filename}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">File Type</dt>
            <dd className="text-sm text-gray-900 mt-1">{file.file_type.toUpperCase()}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">File Size</dt>
            <dd className="text-sm text-gray-900 mt-1">{formatFileSize(file.file_size)}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">Upload Date</dt>
            <dd className="text-sm text-gray-900 mt-1">{formatDate(file.upload_date)}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">Content Type</dt>
            <dd className="text-sm text-gray-900 mt-1">{file.content_type}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">Storage</dt>
            <dd className="text-sm text-gray-900 mt-1">
              {file.storage_type === 'local' ? 'Local Storage' : 'Cloud Storage'}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
};

export default FilePreview;