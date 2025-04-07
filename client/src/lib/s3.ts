import { apiRequest } from "@/lib/queryClient";
import { Bucket, S3File, fileSchema } from "@shared/schema";
import { z } from "zod";

/**
 * List files in a bucket with optional prefix
 */
export const listFiles = async (bucketId: number, prefix: string = ""): Promise<S3File[]> => {
  console.log("Fetching files with prefix:", prefix);

  // Make sure we handle the prefix properly
  // Remove URL encoding if it exists in the prefix parameter
  let cleanPrefix = prefix;
  if (prefix.includes('%')) {
    try {
      cleanPrefix = decodeURIComponent(prefix);
    } catch (e) {
      console.error("Error decoding prefix:", e);
    }
  }

  const response = await apiRequest(
    "GET", 
    `/api/buckets/${bucketId}/files?prefix=${encodeURIComponent(cleanPrefix)}`,
  );
  
  try {
    const data = await response.json();
    console.log(`List files result for prefix "${prefix}":`, data.length, "items");
    
    // Ensure lastModified is properly handled for each file
    data.forEach((file: any) => {
      if (file.lastModified && typeof file.lastModified === 'string') {
        file.lastModified = new Date(file.lastModified);
      }
    });
    
    return z.array(fileSchema).parse(data);
  } catch (error) {
    console.error("Error parsing list files response:", error);
    throw error;
  }
};

/**
 * Search files in a bucket
 */
export const searchFiles = async (bucketId: number, query: string): Promise<S3File[]> => {
  const response = await apiRequest(
    "GET", 
    `/api/buckets/${bucketId}/search?query=${encodeURIComponent(query)}`,
  );
  
  try {
    const data = await response.json();
    console.log(`Search files result for query "${query}":`, data.length, "items");
    
    // Ensure lastModified is properly handled for each file
    data.forEach((file: any) => {
      if (file.lastModified && typeof file.lastModified === 'string') {
        file.lastModified = new Date(file.lastModified);
      }
    });
    
    return z.array(fileSchema).parse(data);
  } catch (error) {
    console.error("Error parsing search files response:", error);
    throw error;
  }
};

/**
 * Create a new folder in a bucket
 */
export const createFolder = async (bucketId: number, path: string): Promise<void> => {
  // Ensure path ends with a trailing slash for S3 folders
  const folderPath = path.endsWith("/") ? path : `${path}/`;
  
  await apiRequest(
    "POST", 
    `/api/buckets/${bucketId}/folders`,
    { path: folderPath }
  );
};

/**
 * Upload a file to the bucket
 */
export const uploadFile = async (bucketId: number, file: File, path: string = ""): Promise<S3File> => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("path", path);
  
  const response = await fetch(`/api/buckets/${bucketId}/upload`, {
    method: "POST",
    body: formData,
    credentials: "include",
  });
  
  if (!response.ok) {
    const error = await response.text();
    console.error("Upload error response:", error);
    throw new Error(error || response.statusText);
  }
  
  try {
    const data = await response.json();
    console.log("Upload result before validation:", data);
    
    // Ensure lastModified is properly handled
    if (data.lastModified && typeof data.lastModified === 'string') {
      data.lastModified = new Date(data.lastModified);
    }
    
    return fileSchema.parse(data);
  } catch (error) {
    console.error("Error parsing upload response:", error);
    throw error;
  }
};

/**
 * Get bucket details
 */
export const getBucket = async (bucketId: number): Promise<Bucket> => {
  const response = await apiRequest("GET", `/api/buckets/${bucketId}`);
  return await response.json();
};

/**
 * Delete a file from a bucket
 */
export const deleteFile = async (bucketId: number, key: string): Promise<void> => {
  await apiRequest(
    "DELETE",
    `/api/buckets/${bucketId}/files?key=${encodeURIComponent(key)}`
  );
};

/**
 * Rename a file in a bucket
 */
export const renameFile = async (bucketId: number, oldKey: string, newKey: string): Promise<S3File> => {
  const response = await apiRequest(
    "POST",
    `/api/buckets/${bucketId}/files/rename`,
    { oldKey, newKey }
  );
  
  try {
    const data = await response.json();
    console.log("Rename result before validation:", data);
    
    // Ensure lastModified is properly handled
    if (data.lastModified && typeof data.lastModified === 'string') {
      data.lastModified = new Date(data.lastModified);
    }
    
    return fileSchema.parse(data);
  } catch (error) {
    console.error("Error parsing rename response:", error);
    throw error;
  }
};
