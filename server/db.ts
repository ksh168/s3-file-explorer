import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Use environment variable for database path if provided, otherwise use default
const dbPath = process.env.DB_PATH || path.join(__dirname, "..", "s3manager.db");

/**
 * Initialize the database
 */
export function initializeDatabase() {
  const db = new Database(dbPath);
  
  // Create users table (from existing schema)
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL
    )
  `);
  
  // Create buckets table
  db.exec(`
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
  
  return db;
}

// Singleton database instance
let dbInstance: Database.Database | null = null;

export function getDatabase(): Database.Database {
  if (!dbInstance) {
    try {
      dbInstance = initializeDatabase();
    } catch (error) {
      console.error("Failed to initialize database:", error);
      throw error;
    }
  }
  
  return dbInstance;
}
