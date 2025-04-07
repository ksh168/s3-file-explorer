import AWS from 'aws-sdk';
import { Readable } from 'stream';
import { Bucket, S3File } from '@shared/schema';
import { getFileTypeFromExtension } from '../client/src/lib/file-utils';

/**
 * Wasabi S3 Client using AWS SDK v2
 * This implements the same interface as our S3Client but uses the older AWS SDK which
 * has better compatibility with S3-compatible services like Wasabi
 */
export class WasabiClient {
  private client: AWS.S3;
  private bucket: Bucket;
  
  constructor(bucket: Bucket) {
    // Completely reset any global AWS configuration
    AWS.config.credentials = null;
    
    // Print raw values for debugging (careful not to log actual credentials)
    console.log("Bucket raw data check:", {
      name: bucket.name,
      provider: bucket.provider,
      endpoint: bucket.endpoint,
      region: bucket.region,
      hasKeys: bucket.accessKey?.length > 0 && bucket.secretKey?.length > 0
    });

    try {
      // Create the S3 client using direct credential properties
      this.client = new AWS.S3({
        accessKeyId: bucket.accessKey,
        secretAccessKey: bucket.secretKey,
        region: bucket.region || 'us-east-1',
        endpoint: bucket.endpoint || 'https://s3.wasabisys.com',
        s3ForcePathStyle: true,
        signatureVersion: 'v4',
        computeChecksums: true,
        correctClockSkew: true,
        httpOptions: { 
          timeout: 60000,
          connectTimeout: 30000
        }
      });
      
      this.bucket = bucket;
      
      console.log("Successfully created Wasabi client");
    } catch (error) {
      console.error("Error creating Wasabi client:", error);
      throw error;
    }
  }
  
  /**
   * List all files in the bucket with optional prefix
   */
  async listFiles(prefix: string = ""): Promise<S3File[]> {
    try {
      console.log(`Listing Wasabi files with prefix: "${prefix}"`);
      
      return new Promise((resolve, reject) => {
        this.client.listObjectsV2({
          Bucket: this.bucket.name,
          Prefix: prefix,
          Delimiter: "/"
        }, (err, data) => {
          if (err) {
            console.error("Error listing Wasabi files:", err);
            return reject(err);
          }
          
          // Debug response data
          console.log(`Wasabi listObjectsV2 response for prefix "${prefix}":`, {
            CommonPrefixes: data.CommonPrefixes?.length || 0,
            Contents: data.Contents?.length || 0,
            Prefix: prefix,
          });
          
          const files: S3File[] = [];
          
          // Add common prefixes as folders
          if (data.CommonPrefixes) {
            for (const commonPrefix of data.CommonPrefixes) {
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
          if (data.Contents) {
            for (const content of data.Contents) {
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
          resolve(files);
        });
      });
    } catch (error) {
      console.error("Error listing Wasabi files:", error);
      throw error;
    }
  }
  
  /**
   * Search for files in the bucket
   */
  async searchFiles(query: string): Promise<S3File[]> {
    try {
      return new Promise((resolve, reject) => {
        // List all files (no delimiter)
        this.client.listObjectsV2({
          Bucket: this.bucket.name
        }, (err, data) => {
          if (err) {
            console.error("Error searching Wasabi files:", err);
            return reject(err);
          }
          
          const files: S3File[] = [];
          const lowerQuery = query.toLowerCase();
          
          if (data.Contents) {
            // If query is empty, return all files
            if (!query) {
              for (const content of data.Contents) {
                if (content.Key) {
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
                }
              }
            } else {
              // Otherwise, filter by the query (partial matching)
              for (const content of data.Contents) {
                if (content.Key && content.Key.toLowerCase().includes(lowerQuery)) {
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
                }
              }
            }
          }
          
          console.log(`Wasabi search for "${query}" found ${files.length} results`);
          resolve(files);
        });
      });
    } catch (error) {
      console.error("Error searching Wasabi files:", error);
      throw error;
    }
  }
  
  /**
   * Create a new folder in the bucket
   */
  async createFolder(path: string): Promise<void> {
    try {
      // Ensure path ends with a slash for S3 folders
      const folderPath = path.endsWith('/') ? path : `${path}/`;
      
      return new Promise((resolve, reject) => {
        this.client.putObject({
          Bucket: this.bucket.name,
          Key: folderPath,
          Body: ''
        }, (err) => {
          if (err) {
            console.error("Error creating Wasabi folder:", err);
            return reject(err);
          }
          resolve();
        });
      });
    } catch (error) {
      console.error("Error creating Wasabi folder:", error);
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
      
      return new Promise((resolve, reject) => {
        this.client.putObject({
          Bucket: this.bucket.name,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype
        }, (err) => {
          if (err) {
            console.error("Error uploading to Wasabi:", err);
            return reject(err);
          }
          
          resolve({
            key,
            size: file.size,
            lastModified: new Date(),
            type: file.mimetype,
            isFolder: false,
            parentPath: prefix,
          });
        });
      });
    } catch (error) {
      console.error("Error uploading to Wasabi:", error);
      throw error;
    }
  }
  
  /**
   * Get a readable stream for a file
   */
  async getFileStream(key: string): Promise<Readable> {
    try {
      const params = {
        Bucket: this.bucket.name,
        Key: key
      };
      
      const stream = this.client.getObject(params).createReadStream();
      return stream as Readable;
    } catch (error) {
      console.error("Error getting Wasabi file stream:", error);
      throw error;
    }
  }

  /**
   * Delete a file from the bucket
   */
  async deleteFile(key: string): Promise<void> {
    try {
      return new Promise((resolve, reject) => {
        this.client.deleteObject({
          Bucket: this.bucket.name,
          Key: key
        }, (err) => {
          if (err) {
            console.error(`Error deleting Wasabi file ${key}:`, err);
            return reject(err);
          }
          console.log(`Successfully deleted file: ${key}`);
          resolve();
        });
      });
    } catch (error) {
      console.error(`Error deleting Wasabi file ${key}:`, error);
      throw error;
    }
  }

  /**
   * Rename (copy then delete) a file in the bucket
   */
  async renameFile(oldKey: string, newKey: string): Promise<S3File> {
    try {
      // First copy the file
      await new Promise<void>((resolve, reject) => {
        this.client.copyObject({
          Bucket: this.bucket.name,
          CopySource: `${this.bucket.name}/${encodeURIComponent(oldKey)}`,
          Key: newKey
        }, (err) => {
          if (err) {
            console.error(`Error copying Wasabi file from ${oldKey} to ${newKey}:`, err);
            return reject(err);
          }
          resolve();
        });
      });
      
      // Then delete the original file
      await this.deleteFile(oldKey);
      
      // Get metadata for the new file
      return new Promise((resolve, reject) => {
        this.client.headObject({
          Bucket: this.bucket.name,
          Key: newKey
        }, (err, data) => {
          if (err) {
            console.error(`Error getting Wasabi file metadata for ${newKey}:`, err);
            return reject(err);
          }
          
          const fileType = getFileTypeFromExtension(newKey);
          
          resolve({
            key: newKey,
            size: data.ContentLength,
            lastModified: data.LastModified,
            etag: data.ETag,
            type: fileType,
            isFolder: false,
            parentPath: newKey.split('/').slice(0, -1).join('/')
          });
        });
      });
    } catch (error) {
      console.error(`Error renaming Wasabi file from ${oldKey} to ${newKey}:`, error);
      throw error;
    }
  }
}