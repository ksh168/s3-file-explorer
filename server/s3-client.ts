import {
  S3Client as AwsS3Client,
  ListObjectsV2Command,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
  CopyObjectCommand,
  HeadObjectCommand
} from "@aws-sdk/client-s3";
import { Bucket, S3File, fileSchema } from "@shared/schema";
import { Readable } from "stream";
import { getFileTypeFromExtension } from "@/lib/file-utils";

export class S3Client {
  private client: AwsS3Client;
  private bucket: Bucket;
  
  constructor(bucket: Bucket) {
    // Special configuration for different providers
    let s3Config: any = {
      credentials: {
        accessKeyId: bucket.accessKey,
        secretAccessKey: bucket.secretKey,
      }
    };
    
    // Provider-specific configurations
    if (bucket.provider === 'aws') {
      // AWS requires region
      s3Config.region = bucket.region && bucket.region.trim() !== '' ? bucket.region : 'us-east-1';
    } 
    else if (bucket.provider === 'wasabi') {
      // Wasabi specific configuration
      s3Config = {
        credentials: {
          accessKeyId: bucket.accessKey,
          secretAccessKey: bucket.secretKey
        },
        endpoint: bucket.endpoint,
        region: bucket.region || 'us-east-1',
        forcePathStyle: false, // Wasabi doesn't support path style
        s3ForcePathStyle: false, // redundant, for older SDK versions
        signatureVersion: 'v4' // Wasabi supports v4 signatures
      };
      
      console.log("Configuring specifically for Wasabi");
    }
    else if (bucket.provider === 'other' || bucket.provider === 'minio' || bucket.provider === 'digitalocean') {
      // For generic S3-compatible providers
      if (bucket.region && bucket.region.trim() !== '') {
        s3Config.region = bucket.region;
      } else {
        s3Config.region = 'us-east-1'; // Default region
      }
      
      // Must set endpoint for non-AWS
      if (bucket.endpoint) {
        s3Config.endpoint = bucket.endpoint;
        s3Config.forcePathStyle = true;
      }
    }
    
    // Auto-detect Wasabi even if not explicitly selected
    if (bucket.endpoint && bucket.endpoint.includes('wasabisys')) {
      // Wasabi specific configuration
      s3Config = {
        credentials: {
          accessKeyId: bucket.accessKey,
          secretAccessKey: bucket.secretKey
        },
        endpoint: bucket.endpoint,
        region: bucket.region || 'us-east-1',
        forcePathStyle: false, // Wasabi doesn't support path style
        s3ForcePathStyle: false, // redundant, for older SDK versions
        signatureVersion: 'v4' // Wasabi supports v4 signatures
      };
      
      console.log("Auto-detected Wasabi from endpoint");
    }
    
    console.log(`Creating S3 client with config:`, { 
      provider: bucket.provider,
      endpoint: bucket.endpoint,
      region: s3Config.region,
      forcePathStyle: !!s3Config.forcePathStyle
    });
    
    this.client = new AwsS3Client(s3Config);
    this.bucket = bucket;
  }
  
  /**
   * List all files in the bucket with optional prefix
   */
  async listFiles(prefix: string = ""): Promise<S3File[]> {
    try {
      console.log(`Listing S3 files with prefix: "${prefix}"`);
      
      const command = new ListObjectsV2Command({
        Bucket: this.bucket.name,
        Prefix: prefix,
        Delimiter: "/",
      });
      
      const response = await this.client.send(command);
      
      // Debug response data
      console.log(`S3 listObjectsV2 response for prefix "${prefix}":`, {
        CommonPrefixes: response.CommonPrefixes?.length || 0,
        Contents: response.Contents?.length || 0,
        Prefix: prefix,
      });
      
      const files: S3File[] = [];
      
      // Add common prefixes as folders
      if (response.CommonPrefixes) {
        for (const commonPrefix of response.CommonPrefixes) {
          if (commonPrefix.Prefix) {
            console.log(`Found CommonPrefix: ${commonPrefix.Prefix}`);
            files.push({
              key: commonPrefix.Prefix,
              isFolder: true,
              parentPath: prefix,
            });
          }
        }
      }
      
      // Add objects as files
      if (response.Contents) {
        for (const content of response.Contents) {
          // Skip the current directory object (ends with /)
          if (content.Key === prefix) {
            console.log(`Skipping current prefix: ${content.Key}`);
            continue;
          }
          
          // Skip folders that were already added as CommonPrefixes
          if (content.Key?.endsWith('/') && content.Key !== prefix) {
            // Only add if it's a direct child of the current prefix
            const relativePath = content.Key.substring(prefix.length);
            console.log(`Found folder Content: ${content.Key}, relativePath: ${relativePath}`);
            
            if (!relativePath.includes('/') || (relativePath.indexOf('/') === relativePath.length - 1)) {
              files.push({
                key: content.Key,
                size: content.Size,
                lastModified: content.LastModified,
                etag: content.ETag,
                isFolder: true,
                parentPath: prefix,
              });
            }
            continue;
          }
          
          // Only include direct children
          if (prefix && content.Key) {
            const relativePath = content.Key.substring(prefix.length);
            if (relativePath.includes('/')) {
              console.log(`Skipping indirect child: ${content.Key}`);
              continue;
            }
          }
          
          if (content.Key) {
            const fileType = getFileTypeFromExtension(content.Key);
            console.log(`Found file: ${content.Key}, type: ${fileType}`);
            
            files.push({
              key: content.Key,
              size: content.Size,
              lastModified: content.LastModified,
              etag: content.ETag,
              type: fileType,
              isFolder: false,
              parentPath: prefix,
            });
          }
        }
      }
      
      console.log(`Found ${files.length} files/folders for prefix "${prefix}"`);
      return files;
    } catch (error) {
      console.error("Error listing S3 files:", error);
      throw error;
    }
  }
  
  /**
   * Search for files in the bucket
   */
  async searchFiles(query: string, maxResults: number = 1000): Promise<S3File[]> {
    try {
      // Check if we can use a prefix-based search (no wildcards at the start)
      const hasLeadingWildcard = query.startsWith('*');
      const prefixQuery = hasLeadingWildcard ? '' : query.split('*')[0];
      
      const files: S3File[] = [];
      let continuationToken: string | undefined;
      
      do {
        // Use prefix filtering when possible to reduce data transfer
        const command = new ListObjectsV2Command({
          Bucket: this.bucket.name,
          Prefix: prefixQuery, // Use prefix filtering when available
          MaxKeys: 1000, // Batch size for each request
          ContinuationToken: continuationToken,
        });
        
        const response = await this.client.send(command);
        
        if (response.Contents) {
          for (const content of response.Contents) {
            if (content.Key) {
              // Apply pattern matching for complex queries
              const isMatch = this.matchesPattern(content.Key, query);
              
              if (isMatch) {
                const fileType = getFileTypeFromExtension(content.Key);
                const isFolder = content.Key.endsWith('/');
                
                files.push({
                  key: content.Key,
                  size: content.Size,
                  lastModified: content.LastModified,
                  etag: content.ETag,
                  type: isFolder ? undefined : fileType,
                  isFolder,
                  parentPath: content.Key.split('/').slice(0, -1).join('/'),
                });
                
                // Stop if we've reached maxResults
                if (files.length >= maxResults) {
                  break;
                }
              }
            }
          }
        }
        
        // Update continuation token for next batch
        continuationToken = response.NextContinuationToken;
        
        // Stop pagination if we've reached maxResults
        if (files.length >= maxResults) {
          break;
        }
      } while (continuationToken);
      
      return files;
    } catch (error) {
      console.error("Error searching S3 files:", error);
      throw error;
    }
  }
  
  /**
   * Check if a file key matches a search pattern
   * Supports:
   * - Standard substring search (no wildcards)
   * - Prefix wildcards (*-suffix)
   * - Suffix wildcards (prefix-*)
   * - Middle wildcards (prefix-*-suffix)
   * - Multiple wildcards (prefix-*-middle-*-suffix)
   */
  private matchesPattern(key: string, pattern: string): boolean {
    // Handle empty pattern
    if (!pattern || pattern.trim() === '') {
      return false;
    }
    
    // Standard search (no wildcards)
    if (!pattern.includes('*')) {
      return key.toLowerCase().includes(pattern.toLowerCase());
    }
    
    // Convert the wildcard pattern to a regex pattern
    let regexPattern = pattern
      .toLowerCase()
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&') // Escape regex special chars except *
      .replace(/\*/g, '.*'); // Replace * with .*
    
    // If pattern doesn't start with *, add implicit .* at start
    if (!pattern.startsWith('*')) {
      regexPattern = '.*' + regexPattern;
    }
    
    // If pattern doesn't end with *, add implicit .* at end
    if (!pattern.endsWith('*')) {
      regexPattern = regexPattern + '.*';
    }
    
    const regex = new RegExp(`^${regexPattern}$`, 'i');
    return regex.test(key.toLowerCase());
  }
  
  /**
   * Create a new folder in the bucket
   */
  async createFolder(path: string): Promise<void> {
    try {
      // Ensure path ends with a slash for S3 folders
      const folderPath = path.endsWith('/') ? path : `${path}/`;
      
      const command = new PutObjectCommand({
        Bucket: this.bucket.name,
        Key: folderPath,
        ContentLength: 0,
      });
      
      await this.client.send(command);
    } catch (error) {
      console.error("Error creating S3 folder:", error);
      throw error;
    }
  }
  
  /**
   * Upload a file to the bucket
   */
  async uploadFile(file: any, prefix: string = ""): Promise<S3File> {
    try {
      // Build the S3 key (path + filename)
      const fileName = file.originalname;
      const key = prefix ? `${prefix}${fileName}` : fileName;
      
      const command = new PutObjectCommand({
        Bucket: this.bucket.name,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      });
      
      await this.client.send(command);
      
      return {
        key,
        size: file.size,
        lastModified: new Date(),
        type: file.mimetype,
        isFolder: false,
        parentPath: prefix,
      };
    } catch (error) {
      console.error("Error uploading to S3:", error);
      throw error;
    }
  }
  
  /**
   * Get file metadata
   */
  async getFileMetadata(key: string): Promise<{ size: number }> {
    try {
      const headCommand = new HeadObjectCommand({
        Bucket: this.bucket.name,
        Key: key,
      });
      
      const response = await this.client.send(headCommand);
      return {
        size: response.ContentLength || 0
      };
    } catch (error) {
      console.error("Error getting S3 file metadata:", error);
      throw error;
    }
  }

  /**
   * Get a readable stream for a file with a specified byte range
   */
  async getFileStreamWithRange(key: string, start: number, end: number): Promise<Readable> {
    try {
      console.log(`Attempting to get file stream for key: "${key}" in bucket "${this.bucket.name}" with range: bytes=${start}-${end}`);
      
      const command = new GetObjectCommand({
        Bucket: this.bucket.name,
        Key: key,
        Range: `bytes=${start}-${end}`
      });
      
      const response = await this.client.send(command);
      
      if (!response.Body) {
        throw new Error("File body is empty");
      }
      
      return response.Body as Readable;
    } catch (error: any) {
      console.error("Error getting S3 file stream with range:", error);
      throw error;
    }
  }
  
  /**
   * Get a readable stream for a file
   */
  async getFileStream(key: string): Promise<Readable> {
    try {
      console.log(`Attempting to get file stream for key: "${key}" in bucket "${this.bucket.name}"`);
      
      // Try to check if file exists first
      try {
        const headCommand = new HeadObjectCommand({
          Bucket: this.bucket.name,
          Key: key,
        });
        
        await this.client.send(headCommand);
      } catch (error: any) {
        // If file doesn't exist, return an empty stream instead of throwing
        if (error.name === 'NoSuchKey' || error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
          console.warn(`File with key "${key}" does not exist in bucket "${this.bucket.name}". Returning empty stream.`);
          // Create and return an empty readable stream
          const emptyStream = new Readable();
          emptyStream.push(null); // signal the end of the stream
          return emptyStream;
        }
        // For other errors, continue to try getting the object anyway
        console.warn(`Error checking if key exists, will try to get object anyway:`, error);
      }
      
      const command = new GetObjectCommand({
        Bucket: this.bucket.name,
        Key: key,
      });
      
      const response = await this.client.send(command);
      
      if (!response.Body) {
        throw new Error("File body is empty");
      }
      
      return response.Body as Readable;
    } catch (error: any) {
      console.error("Error getting S3 file stream:", error);
      
      // If file doesn't exist, return an empty stream instead of throwing
      if (error.name === 'NoSuchKey' || error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
        console.warn(`File with key "${key}" does not exist in bucket "${this.bucket.name}". Returning empty stream.`);
        // Create and return an empty readable stream
        const emptyStream = new Readable();
        emptyStream.push(null); // signal the end of the stream
        return emptyStream;
      }
      
      throw error;
    }
  }

  /**
   * Delete a file from the bucket
   */
  async deleteFile(key: string): Promise<void> {
    try {
      const command = new DeleteObjectCommand({
        Bucket: this.bucket.name,
        Key: key,
      });
      
      await this.client.send(command);
      console.log(`Successfully deleted file: ${key}`);
    } catch (error) {
      console.error(`Error deleting file ${key}:`, error);
      throw error;
    }
  }

  /**
   * Rename (copy then delete) a file in the bucket
   */
  async renameFile(oldKey: string, newKey: string): Promise<S3File> {
    try {
      // First copy the file to the new key
      const copyCommand = new CopyObjectCommand({
        Bucket: this.bucket.name,
        CopySource: `${this.bucket.name}/${encodeURIComponent(oldKey)}`,
        Key: newKey
      });
      
      await this.client.send(copyCommand);
      
      // Then delete the old file
      const deleteCommand = new DeleteObjectCommand({
        Bucket: this.bucket.name,
        Key: oldKey
      });
      
      await this.client.send(deleteCommand);
      
      // Get the metadata for the new file
      const headCommand = new HeadObjectCommand({
        Bucket: this.bucket.name,
        Key: newKey
      });
      
      const headResponse = await this.client.send(headCommand);
      
      const fileType = getFileTypeFromExtension(newKey);
      
      // Return info about the new file
      return {
        key: newKey,
        size: headResponse.ContentLength,
        lastModified: headResponse.LastModified,
        etag: headResponse.ETag,
        type: fileType,
        isFolder: false,
        parentPath: newKey.split('/').slice(0, -1).join('/')
      };
    } catch (error) {
      console.error(`Error renaming file from ${oldKey} to ${newKey}:`, error);
      throw error;
    }
  }
}
