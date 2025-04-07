import { apiRequest } from "@/lib/queryClient";
import { Bucket, S3File, fileSchema } from "@shared/schema";
import { z } from "zod";

/**
 * List files in a bucket with optional prefix
 */
export const listFiles = async (bucketId: number, prefix: string = ""): Promise<S3File[]> => {
  const response = await apiRequest(
    "GET", 
    `/api/buckets/${bucketId}/files?prefix=${encodeURIComponent(prefix)}`,
  );
  const data = await response.json();
  return z.array(fileSchema).parse(data);
};

/**
 * Search files in a bucket
 */
export const searchFiles = async (bucketId: number, query: string): Promise<S3File[]> => {
  const response = await apiRequest(
    "GET", 
    `/api/buckets/${bucketId}/search?query=${encodeURIComponent(query)}`,
  );
  const data = await response.json();
  return z.array(fileSchema).parse(data);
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
    throw new Error(error || response.statusText);
  }
  
  const data = await response.json();
  return fileSchema.parse(data);
};

/**
 * Get bucket details
 */
export const getBucket = async (bucketId: number): Promise<Bucket> => {
  const response = await apiRequest("GET", `/api/buckets/${bucketId}`);
  return await response.json();
};
