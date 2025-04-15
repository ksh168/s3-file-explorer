import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { S3Client } from "./s3-client";
import { WasabiClient } from "./wasabi-client";
import { insertBucketSchema } from "@shared/schema";
import multer from "multer";
import { z } from "zod";
import { ZodError } from "zod";
import { fromZodError } from "zod-validation-error";
import path from "path";
import { getFileTypeFromExtension } from "../client/src/lib/file-utils";

// Set up multer for file uploads
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Client-side routes - Add this section to handle client-side routes
  app.get('/change-password', (req, res) => {
    // In development, Vite will handle this
    if (app.get("env") === "development") {
      res.sendFile(path.join(process.cwd(), 'client/index.html'));
    } else {
      res.sendFile(path.join(process.cwd(), 'dist/client/index.html'));
    }
  });
  
  // Buckets API
  
  // Get all buckets
  app.get("/api/buckets", async (req, res) => {
    try {
      const buckets = await storage.getAllBuckets();
      res.json(buckets);
    } catch (error) {
      console.error("Error fetching buckets:", error);
      res.status(500).json({ message: "Failed to fetch buckets" });
    }
  });
  
  // Get a specific bucket
  app.get("/api/buckets/:id", async (req, res) => {
    try {
      const bucketId = parseInt(req.params.id, 10);
      const bucket = await storage.getBucket(bucketId);
      
      if (!bucket) {
        return res.status(404).json({ message: "Bucket not found" });
      }
      
      res.json(bucket);
    } catch (error) {
      console.error("Error fetching bucket:", error);
      res.status(500).json({ message: "Failed to fetch bucket" });
    }
  });
  
  // Create a new bucket
  app.post("/api/buckets", async (req, res) => {
    try {
      const bucketData = insertBucketSchema.parse(req.body);
      const newBucket = await storage.createBucket({
        ...bucketData,
        createdAt: new Date().toISOString(),
      });
      
      res.status(201).json(newBucket);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      
      console.error("Error creating bucket:", error);
      res.status(500).json({ message: "Failed to create bucket" });
    }
  });
  
  // Activate a bucket
  app.get("/api/buckets/:id/activate", async (req, res) => {
    try {
      const bucketId = parseInt(req.params.id, 10);
      const bucket = await storage.getBucket(bucketId);
      
      if (!bucket) {
        return res.status(404).json({ message: "Bucket not found" });
      }
      
      // Set this bucket as active and others as inactive
      await storage.setActiveBucket(bucketId);
      
      res.json({ message: "Bucket activated successfully" });
    } catch (error) {
      console.error("Error activating bucket:", error);
      res.status(500).json({ message: "Failed to activate bucket" });
    }
  });
  
  // Delete a bucket
  app.delete("/api/buckets/:id", async (req, res) => {
    try {
      const bucketId = parseInt(req.params.id, 10);
      const bucket = await storage.getBucket(bucketId);
      
      if (!bucket) {
        return res.status(404).json({ message: "Bucket not found" });
      }
      
      await storage.deleteBucket(bucketId);
      
      res.json({ message: "Bucket deleted successfully" });
    } catch (error) {
      console.error("Error deleting bucket:", error);
      res.status(500).json({ message: "Failed to delete bucket" });
    }
  });
  
  // Update a bucket
  app.put("/api/buckets/:id", async (req, res) => {
    try {
      console.log("Received PUT request to update bucket:", req.params.id);
      console.log("Request body:", JSON.stringify(req.body));
      
      const bucketId = parseInt(req.params.id, 10);
      if (isNaN(bucketId)) {
        return res.status(400).json({ message: "Invalid bucket ID" });
      }
      
      const bucket = await storage.getBucket(bucketId);
      
      if (!bucket) {
        console.log("Bucket not found with id:", bucketId);
        return res.status(404).json({ message: "Bucket not found" });
      }
      console.log("Found existing bucket:", JSON.stringify(bucket));
      
      // Create a schema for bucket updates
      const updateBucketSchema = z.object({
        name: z.string().min(1, "Bucket name is required").optional(),
        provider: z.enum(["aws", "wasabi", "digitalocean", "backblaze", "minio", "other"], {
          errorMap: () => ({ message: "Invalid provider" }),
        }).optional(),
        region: z.string().optional(),
        endpoint: z.string().nullable().optional(),
        accessKey: z.string().min(1, "Access key is required").optional(),
        secretKey: z.string().min(1, "Secret key is required").optional(),
      });
      
      let bucketData;
      try {
        bucketData = updateBucketSchema.parse(req.body);
        console.log("Validated bucket data for update:", JSON.stringify(bucketData));
      } catch (validationError) {
        if (validationError instanceof ZodError) {
          const errorDetails = fromZodError(validationError);
          console.error("Validation error:", errorDetails);
          return res.status(400).json({ 
            message: "Validation error", 
            details: errorDetails.details 
          });
        }
        throw validationError;
      }
      
      // Update the bucket
      try {
        const updatedBucket = await storage.updateBucket(bucketId, bucketData);
        console.log("Bucket updated successfully:", JSON.stringify(updatedBucket));
        return res.json(updatedBucket);
      } catch (updateError) {
        console.error("Error in storage.updateBucket:", updateError);
        return res.status(500).json({ 
          message: "Failed to update bucket in database",
          error: updateError instanceof Error ? updateError.message : "Unknown error"
        });
      }
    } catch (error) {
      console.error("Unexpected error updating bucket:", error);
      res.status(500).json({ 
        message: "Failed to update bucket",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });
  
  // List files in a bucket
  app.get("/api/buckets/:id/files", async (req, res) => {
    try {
      const bucketId = parseInt(req.params.id, 10);
      const prefix = req.query.prefix as string || "";
      
      const bucket = await storage.getBucket(bucketId);
      if (!bucket) {
        return res.status(404).json({ message: "Bucket not found" });
      }
      
      try {
        let files;
        // Use the appropriate client based on the provider
        if (bucket.provider === 'wasabi' || bucket.endpoint?.includes('wasabisys')) {
          const wasabiClient = new WasabiClient(bucket);
          files = await wasabiClient.listFiles(prefix);
        } else {
          const s3Client = new S3Client(bucket);
          files = await s3Client.listFiles(prefix);
        }
        
        res.json(files);
      } catch (listError) {
        console.error("Error listing files:", listError);
        // Don't fail completely, just return an empty array
        res.json([]);
      }
    } catch (error) {
      console.error("Error in list files endpoint:", error);
      res.status(500).json({ 
        message: `Failed to list files: ${error instanceof Error ? error.message : "Unknown error"}`
      });
    }
  });
  
  // Search files in a bucket
  app.get("/api/buckets/:id/search", async (req, res) => {
    try {
      const bucketId = parseInt(req.params.id, 10);
      const query = req.query.query as string || "";
      const maxResults = req.query.maxResults ? parseInt(req.query.maxResults as string, 10) : 1000;
      
      if (!query) {
        return res.status(400).json({ message: "Search query is required" });
      }
      
      console.log(`Searching bucket ${bucketId} for "${query}" (max: ${maxResults} results)`);
      
      const bucket = await storage.getBucket(bucketId);
      if (!bucket) {
        return res.status(404).json({ message: "Bucket not found" });
      }
      
      let files;
      // Use the appropriate client based on the provider
      if (bucket.provider === 'wasabi' || bucket.endpoint?.includes('wasabisys')) {
        const wasabiClient = new WasabiClient(bucket);
        files = await wasabiClient.searchFiles(query, maxResults);
      } else {
        const s3Client = new S3Client(bucket);
        files = await s3Client.searchFiles(query, maxResults);
      }
      
      console.log(`Found ${files.length} matching files for query "${query}"`);
      res.json(files);
    } catch (error) {
      console.error("Error searching files:", error);
      res.status(500).json({ message: "Failed to search files" });
    }
  });
  
  // Create a new folder
  app.post("/api/buckets/:id/folders", async (req, res) => {
    try {
      const bucketId = parseInt(req.params.id, 10);
      const { path } = req.body;
      
      if (!path) {
        return res.status(400).json({ message: "Folder path is required" });
      }
      
      const bucket = await storage.getBucket(bucketId);
      if (!bucket) {
        return res.status(404).json({ message: "Bucket not found" });
      }
      
      // Use the appropriate client based on the provider
      if (bucket.provider === 'wasabi' || bucket.endpoint?.includes('wasabisys')) {
        const wasabiClient = new WasabiClient(bucket);
        await wasabiClient.createFolder(path);
      } else {
        const s3Client = new S3Client(bucket);
        await s3Client.createFolder(path);
      }
      
      res.status(201).json({ message: "Folder created successfully" });
    } catch (error) {
      console.error("Error creating folder:", error);
      res.status(500).json({ message: "Failed to create folder" });
    }
  });
  
  // Upload a file
  app.post("/api/buckets/:id/upload", upload.single("file"), async (req, res) => {
    try {
      const bucketId = parseInt(req.params.id, 10);
      const file = req.file;
      const path = req.body.path || "";
      
      if (!file) {
        return res.status(400).json({ message: "No file uploaded" });
      }
      
      const bucket = await storage.getBucket(bucketId);
      if (!bucket) {
        return res.status(404).json({ message: "Bucket not found" });
      }
      
      let uploadResult;
      // Use the appropriate client based on the provider
      if (bucket.provider === 'wasabi' || bucket.endpoint?.includes('wasabisys')) {
        const wasabiClient = new WasabiClient(bucket);
        uploadResult = await wasabiClient.uploadFile(file, path);
      } else {
        const s3Client = new S3Client(bucket);
        uploadResult = await s3Client.uploadFile(file, path);
      }
      
      res.status(201).json(uploadResult);
    } catch (error) {
      console.error("Error uploading file:", error);
      res.status(500).json({ 
        message: `Failed to upload file: ${error instanceof Error ? error.message : "Unknown error"}`
      });
    }
  });
  
  // Download a file
  app.get("/api/buckets/:id/files/download", async (req, res) => {
    try {
      const bucketId = parseInt(req.params.id, 10);
      const key = req.query.key as string;
      
      if (!key) {
        return res.status(400).json({ message: "File key is required" });
      }
      
      const bucket = await storage.getBucket(bucketId);
      if (!bucket) {
        return res.status(404).json({ message: "Bucket not found" });
      }
      
      try {
        // Get the file name and type from the key
        const fileName = key.split('/').pop() || key;
        const extension = fileName.split('.').pop()?.toLowerCase() || '';
        const isVideo = ['mp4', 'webm', 'ogg', 'mov', 'avi'].includes(extension);
        
        // Check if this is a range request (for video seeking)
        const range = req.headers.range;
        
        // For video files, handle range requests for seeking
        if (isVideo && range) {
          // Use the appropriate client based on the provider
          let fileSize = 0;
          let s3Client;
          let wasabiClient;
          
          if (bucket.provider === 'wasabi' || bucket.endpoint?.includes('wasabisys')) {
            wasabiClient = new WasabiClient(bucket);
            const metadata = await wasabiClient.getFileMetadata(key);
            fileSize = metadata.size || 0;
          } else {
            s3Client = new S3Client(bucket);
            const metadata = await s3Client.getFileMetadata(key);
            fileSize = metadata.size || 0;
          }
          
          if (fileSize === 0) {
            return res.status(404).json({ message: "File size unknown" });
          }
          
          // Parse the range header
          const parts = range.replace(/bytes=/, "").split("-");
          const start = parseInt(parts[0], 10);
          const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
          const chunkSize = (end - start) + 1;
          
          const MAX_CHUNK_SIZE = 1 * 1024 * 1024; // 0.5MB max chunk
          let adjustedEnd = end;
          let adjustedChunkSize = chunkSize;
          
          if (chunkSize > MAX_CHUNK_SIZE) {
            adjustedEnd = start + MAX_CHUNK_SIZE - 1;
            adjustedChunkSize = MAX_CHUNK_SIZE;
            console.log(`Limiting large range request to ${MAX_CHUNK_SIZE / (1024 * 1024)}MB: bytes=${start}-${adjustedEnd}/${fileSize}`);
          }
          
          // Set appropriate headers for range response
          res.status(206);
          res.setHeader('Content-Range', `bytes ${start}-${adjustedEnd}/${fileSize}`);
          res.setHeader('Accept-Ranges', 'bytes');
          res.setHeader('Content-Length', adjustedChunkSize);
          res.setHeader('Content-Type', getFileTypeFromExtension(fileName));
          
          // Get the file stream with range
          let fileStream;
          if (bucket.provider === 'wasabi' || bucket.endpoint?.includes('wasabisys')) {
            fileStream = await wasabiClient?.getFileStreamWithRange(key, start, adjustedEnd);
          } else {
            fileStream = await s3Client?.getFileStreamWithRange(key, start, adjustedEnd);
          }
          
          // Pipe the file stream to the response
          fileStream.pipe(res);
        } else {
          // Regular file download without ranges
          let fileStream;
          // Use the appropriate client based on the provider
          if (bucket.provider === 'wasabi' || bucket.endpoint?.includes('wasabisys')) {
            const wasabiClient = new WasabiClient(bucket);
            fileStream = await wasabiClient.getFileStream(key);
          } else {
            const s3Client = new S3Client(bucket);
            fileStream = await s3Client.getFileStream(key);
          }
          
          // Set appropriate content type
          const contentType = isVideo 
            ? getFileTypeFromExtension(fileName) 
            : 'application/octet-stream';
          
          // For videos, don't set as attachment to allow inline playing
          if (isVideo) {
            res.setHeader('Content-Type', contentType);
            res.setHeader('Accept-Ranges', 'bytes');
          } else {
            // For non-videos, set as attachment
            res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
            res.setHeader('Content-Type', contentType);
          }
          
          // Pipe the file stream to the response
          fileStream.pipe(res);
        }
      } catch (streamError) {
        console.error("Error getting file stream:", streamError);
        return res.status(404).json({ 
          message: `File not found: ${key}`,
          error: streamError instanceof Error ? streamError.message : "Unknown error"
        });
      }
    } catch (error) {
      console.error("Error downloading file:", error);
      res.status(500).json({ 
        message: `Failed to download file: ${error instanceof Error ? error.message : "Unknown error"}`
      });
    }
  });
  
  // Get file thumbnail
  app.get("/api/buckets/:id/files/thumbnail", async (req, res) => {
    try {
      const bucketId = parseInt(req.params.id, 10);
      const key = req.query.key as string;
      
      if (!key) {
        return res.status(400).json({ message: "File key is required" });
      }
      
      const bucket = await storage.getBucket(bucketId);
      if (!bucket) {
        return res.status(404).json({ message: "Bucket not found" });
      }
      
      let fileStream;
      // Use the appropriate client based on the provider
      if (bucket.provider === 'wasabi' || bucket.endpoint?.includes('wasabisys')) {
        const wasabiClient = new WasabiClient(bucket);
        fileStream = await wasabiClient.getFileStream(key);
      } else {
        const s3Client = new S3Client(bucket);
        fileStream = await s3Client.getFileStream(key);
      }
      
      // Determine content type based on file extension
      const extension = key.split('.').pop()?.toLowerCase() || '';
      const contentTypeMap: Record<string, string> = {
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg',
        'png': 'image/png',
        'gif': 'image/gif',
        'webp': 'image/webp',
        'bmp': 'image/bmp',
        'svg': 'image/svg+xml',
      };
      
      const contentType = contentTypeMap[extension] || 'application/octet-stream';
      res.setHeader('Content-Type', contentType);
      
      // Pipe the file stream to the response
      fileStream.pipe(res);
    } catch (error) {
      console.error("Error getting thumbnail:", error);
      res.status(500).json({ 
        message: `Failed to get thumbnail: ${error instanceof Error ? error.message : "Unknown error"}`
      });
    }
  });

  // Delete a file
  app.delete("/api/buckets/:id/files", async (req, res) => {
    try {
      const bucketId = parseInt(req.params.id, 10);
      const key = req.query.key as string;
      
      if (!key) {
        return res.status(400).json({ message: "File key is required" });
      }
      
      const bucket = await storage.getBucket(bucketId);
      if (!bucket) {
        return res.status(404).json({ message: "Bucket not found" });
      }
      
      // Use the appropriate client based on the provider
      if (bucket.provider === 'wasabi' || bucket.endpoint?.includes('wasabisys')) {
        const wasabiClient = new WasabiClient(bucket);
        await wasabiClient.deleteFile(key);
      } else {
        const s3Client = new S3Client(bucket);
        await s3Client.deleteFile(key);
      }
      
      res.json({ message: "File deleted successfully" });
    } catch (error) {
      console.error("Error deleting file:", error);
      res.status(500).json({ 
        message: `Failed to delete file: ${error instanceof Error ? error.message : "Unknown error"}`
      });
    }
  });

  // Rename a file
  app.post("/api/buckets/:id/files/rename", async (req, res) => {
    try {
      const bucketId = parseInt(req.params.id, 10);
      const { oldKey, newKey } = req.body;
      
      if (!oldKey || !newKey) {
        return res.status(400).json({ message: "Both oldKey and newKey are required" });
      }
      
      const bucket = await storage.getBucket(bucketId);
      if (!bucket) {
        return res.status(404).json({ message: "Bucket not found" });
      }
      
      let file;
      // Use the appropriate client based on the provider
      if (bucket.provider === 'wasabi' || bucket.endpoint?.includes('wasabisys')) {
        const wasabiClient = new WasabiClient(bucket);
        file = await wasabiClient.renameFile(oldKey, newKey);
      } else {
        const s3Client = new S3Client(bucket);
        file = await s3Client.renameFile(oldKey, newKey);
      }
      
      res.json(file);
    } catch (error) {
      console.error("Error renaming file:", error);
      res.status(500).json({ 
        message: `Failed to rename file: ${error instanceof Error ? error.message : "Unknown error"}`
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
