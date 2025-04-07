import { pgTable, text, serial, integer, boolean, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// S3 bucket connection information
export const buckets = pgTable("buckets", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  provider: text("provider").notNull(), // aws, digitalocean, backblaze, minio, other
  region: text("region").notNull(),
  endpoint: text("endpoint"), // Optional for AWS S3, required for others
  accessKey: text("access_key").notNull(),
  secretKey: text("secret_key").notNull(),
  isActive: boolean("is_active").default(false),
  createdAt: text("created_at").notNull(),
});

export const insertBucketSchema = createInsertSchema(buckets)
  .omit({ id: true, isActive: true, createdAt: true })
  .extend({
    provider: z.enum(["aws", "wasabi", "digitalocean", "backblaze", "minio", "other"]),
    endpoint: z.string().optional(),
  });

export type InsertBucket = z.infer<typeof insertBucketSchema>;
export type Bucket = typeof buckets.$inferSelect;

// File and folder representation (not stored in DB, only for type safety)
export const fileSchema = z.object({
  key: z.string(), // S3 object key
  size: z.number().optional(),
  // Allow lastModified to be either a string or a date to handle different formats from S3
  lastModified: z.union([z.string(), z.date()]).optional(),
  etag: z.string().optional(),
  type: z.string().optional(),
  isFolder: z.boolean().default(false),
  parentPath: z.string().optional(),
});

export type S3File = z.infer<typeof fileSchema>;

// User schema from existing file
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
