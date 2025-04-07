/**
 * Format file size in bytes to human-readable format
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Determine file type from extension
 */
export const getFileTypeFromExtension = (filename: string): string => {
  const extension = filename.split('.').pop()?.toLowerCase() || '';
  
  const mimeTypes: Record<string, string> = {
    // Images
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'png': 'image/png',
    'gif': 'image/gif',
    'svg': 'image/svg+xml',
    'webp': 'image/webp',
    'bmp': 'image/bmp',
    
    // Videos
    'mp4': 'video/mp4',
    'webm': 'video/webm',
    'ogg': 'video/ogg',
    'mov': 'video/quicktime',
    'avi': 'video/x-msvideo',
    
    // Documents
    'pdf': 'application/pdf',
    'doc': 'application/msword',
    'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'xls': 'application/vnd.ms-excel',
    'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'ppt': 'application/vnd.ms-powerpoint',
    'pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    
    // Text
    'txt': 'text/plain',
    'html': 'text/html',
    'css': 'text/css',
    'js': 'text/javascript',
    'json': 'application/json',
    'xml': 'application/xml',
    
    // Archives
    'zip': 'application/zip',
    'rar': 'application/x-rar-compressed',
    'tar': 'application/x-tar',
    '7z': 'application/x-7z-compressed',
  };
  
  return mimeTypes[extension] || 'application/octet-stream';
};

/**
 * Parse S3 key to get file path components
 */
export const parseS3Key = (key: string): { 
  fileName: string; 
  path: string;
  pathParts: string[];
} => {
  const parts = key.split('/').filter(Boolean);
  const fileName = parts.pop() || '';
  const path = parts.join('/');
  
  return {
    fileName,
    path: path ? `${path}/` : '',
    pathParts: parts,
  };
};

/**
 * Create breadcrumb items from a path
 */
export const createBreadcrumbItems = (path: string, bucketId: number) => {
  if (!path) return [];
  
  const parts = path.split('/').filter(Boolean);
  let currentPath = '';
  
  console.log("Creating breadcrumbs for path:", path);
  console.log("Path parts:", parts);
  
  return parts.map((part) => {
    currentPath += `${part}/`;
    
    // Ensure clean path before encoding for URL
    const encodedPath = encodeURIComponent(currentPath);
    console.log(`Breadcrumb item: ${part} -> ${encodedPath}`);
    
    return {
      label: part,
      path: `/bucket/${bucketId}/folder/${encodedPath}`,
    };
  });
};
