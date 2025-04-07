import { Bucket, InsertBucket } from "@shared/schema";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Use environment variable for database path if provided, otherwise use default
const dbPath = process.env.DB_PATH || path.join(__dirname, "..", "s3manager.db");

export interface IStorage {
  // User methods from existing file
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Bucket methods
  getAllBuckets(): Promise<Bucket[]>;
  getBucket(id: number): Promise<Bucket | undefined>;
  createBucket(bucket: InsertBucket & { createdAt: string }): Promise<Bucket>;
  updateBucket(id: number, bucket: Partial<Bucket>): Promise<Bucket>;
  deleteBucket(id: number): Promise<void>;
  setActiveBucket(id: number): Promise<void>;
}

// Types required by existing interface
interface User {
  id: number;
  username: string;
  password: string;
}

interface InsertUser {
  username: string;
  password: string;
}

export class SqliteStorage implements IStorage {
  private db: Database.Database;
  
  constructor() {
    this.db = new Database(dbPath);
    this.init();
  }
  
  private init() {
    // Create users table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL
      )
    `);
    
    // Create buckets table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS buckets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        provider TEXT NOT NULL,
        region TEXT NOT NULL,
        endpoint TEXT,
        access_key TEXT NOT NULL,
        secret_key TEXT NOT NULL,
        is_active INTEGER DEFAULT 0,
        created_at TEXT NOT NULL
      )
    `);
  }
  
  // User methods from existing interface
  async getUser(id: number): Promise<User | undefined> {
    const user = this.db.prepare("SELECT * FROM users WHERE id = ?").get(id);
    return user as User | undefined;
  }
  
  async getUserByUsername(username: string): Promise<User | undefined> {
    const user = this.db.prepare("SELECT * FROM users WHERE username = ?").get(username);
    return user as User | undefined;
  }
  
  async createUser(user: InsertUser): Promise<User> {
    const result = this.db.prepare(
      "INSERT INTO users (username, password) VALUES (?, ?)"
    ).run(user.username, user.password);
    
    return {
      id: result.lastInsertRowid as number,
      ...user,
    };
  }
  
  // Bucket methods
  async getAllBuckets(): Promise<Bucket[]> {
    const buckets = this.db.prepare("SELECT * FROM buckets").all();
    return buckets.map(bucket => ({
      id: bucket.id,
      name: bucket.name,
      provider: bucket.provider,
      region: bucket.region,
      endpoint: bucket.endpoint,
      accessKey: bucket.access_key,
      secretKey: bucket.secret_key,
      isActive: Boolean(bucket.is_active),
      createdAt: bucket.created_at
    })) as Bucket[];
  }
  
  async getBucket(id: number): Promise<Bucket | undefined> {
    const bucket = this.db.prepare("SELECT * FROM buckets WHERE id = ?").get(id);
    
    if (!bucket) return undefined;
    
    return {
      id: bucket.id,
      name: bucket.name,
      provider: bucket.provider,
      region: bucket.region,
      endpoint: bucket.endpoint,
      accessKey: bucket.access_key,
      secretKey: bucket.secret_key,
      isActive: Boolean(bucket.is_active),
      createdAt: bucket.created_at
    } as Bucket;
  }
  
  async createBucket(bucket: InsertBucket & { createdAt: string }): Promise<Bucket> {
    // Check if endpoint is undefined and convert to null for SQLite
    const endpoint = bucket.endpoint === undefined ? null : bucket.endpoint;
    
    const result = this.db.prepare(`
      INSERT INTO buckets (
        name, provider, region, endpoint, access_key, secret_key, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      bucket.name,
      bucket.provider,
      bucket.region,
      endpoint,
      bucket.accessKey,
      bucket.secretKey,
      bucket.createdAt
    );
    
    return {
      id: result.lastInsertRowid as number,
      ...bucket,
      isActive: false,
    };
  }
  
  async updateBucket(id: number, bucket: Partial<Bucket>): Promise<Bucket> {
    console.log("updateBucket called with id:", id, "and data:", bucket);
    
    const existingBucket = await this.getBucket(id);
    
    if (!existingBucket) {
      console.error("Bucket not found with id:", id);
      throw new Error("Bucket not found");
    }
    console.log("Found existing bucket:", existingBucket);
    
    const updatedBucket = {
      ...existingBucket,
      ...bucket,
    };
    console.log("Merged bucket data:", updatedBucket);
    
    // Update only the provided fields
    let query = "UPDATE buckets SET ";
    const params: any[] = [];
    const updateFields: string[] = [];
    
    if (bucket.name !== undefined) {
      updateFields.push("name = ?");
      params.push(bucket.name);
    }
    
    if (bucket.provider !== undefined) {
      updateFields.push("provider = ?");
      params.push(bucket.provider);
    }
    
    if (bucket.region !== undefined) {
      updateFields.push("region = ?");
      params.push(bucket.region);
    }
    
    if (bucket.endpoint !== undefined) {
      updateFields.push("endpoint = ?");
      params.push(bucket.endpoint);
    }
    
    if (bucket.accessKey !== undefined) {
      updateFields.push("access_key = ?");
      params.push(bucket.accessKey);
    }
    
    if (bucket.secretKey !== undefined) {
      updateFields.push("secret_key = ?");
      params.push(bucket.secretKey);
    }
    
    if (bucket.isActive !== undefined) {
      updateFields.push("is_active = ?");
      params.push(bucket.isActive ? 1 : 0);
    }
    
    if (updateFields.length === 0) {
      console.log("No fields to update, returning existing bucket");
      return existingBucket;
    }
    
    query += updateFields.join(", ") + " WHERE id = ?";
    params.push(id);
    
    console.log("Executing SQL query:", query, "with params:", params);
    try {
      this.db.prepare(query).run(...params);
      console.log("Database update successful");
      return updatedBucket;
    } catch (error) {
      console.error("Error executing SQL query:", error);
      throw error;
    }
  }
  
  async deleteBucket(id: number): Promise<void> {
    this.db.prepare("DELETE FROM buckets WHERE id = ?").run(id);
  }
  
  async setActiveBucket(id: number): Promise<void> {
    // First, set all buckets to inactive
    this.db.prepare("UPDATE buckets SET is_active = 0").run();
    
    // Then set the specified bucket to active
    this.db.prepare("UPDATE buckets SET is_active = 1 WHERE id = ?").run(id);
  }
}

// Memory storage implementation for backward compatibility
export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private buckets: Map<number, Bucket>;
  private currentUserId: number;
  private currentBucketId: number;
  
  constructor() {
    this.users = new Map();
    this.buckets = new Map();
    this.currentUserId = 1;
    this.currentBucketId = 1;
  }
  
  // User methods
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }
  
  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }
  
  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }
  
  // Bucket methods
  async getAllBuckets(): Promise<Bucket[]> {
    return Array.from(this.buckets.values());
  }
  
  async getBucket(id: number): Promise<Bucket | undefined> {
    return this.buckets.get(id);
  }
  
  async createBucket(bucket: InsertBucket & { createdAt: string }): Promise<Bucket> {
    const id = this.currentBucketId++;
    const newBucket: Bucket = {
      ...bucket,
      id,
      isActive: false,
    };
    this.buckets.set(id, newBucket);
    return newBucket;
  }
  
  async updateBucket(id: number, bucket: Partial<Bucket>): Promise<Bucket> {
    const existingBucket = this.buckets.get(id);
    
    if (!existingBucket) {
      throw new Error("Bucket not found");
    }
    
    const updatedBucket = {
      ...existingBucket,
      ...bucket,
    };
    
    this.buckets.set(id, updatedBucket);
    return updatedBucket;
  }
  
  async deleteBucket(id: number): Promise<void> {
    this.buckets.delete(id);
  }
  
  async setActiveBucket(id: number): Promise<void> {
    // Set all buckets to inactive
    for (const bucket of this.buckets.values()) {
      bucket.isActive = false;
    }
    
    // Set the specified bucket to active
    const bucket = this.buckets.get(id);
    if (bucket) {
      bucket.isActive = true;
    }
  }
}

// Create and export the appropriate storage implementation
let storageInstance: IStorage;

try {
  // Try to use SQLite storage first
  storageInstance = new SqliteStorage();
  console.log("Using SQLite storage");
} catch (error) {
  // Fall back to memory storage if SQLite fails
  console.warn("Failed to initialize SQLite storage, falling back to in-memory storage:", error);
  storageInstance = new MemStorage();
}

export const storage = storageInstance;
