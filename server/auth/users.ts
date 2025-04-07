import bcrypt from 'bcrypt';
import { getDatabase } from '../db';

// User type definition
export interface User {
  id: number;
  username: string;
  password?: string; // Include password in the interface but marked as optional for safe returns
}

// Create a new user
export async function createUser(username: string, password: string): Promise<User | null> {
  try {
    // Hash password with bcrypt
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    const db = getDatabase();
    
    // Check if user already exists
    const existingUser = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (existingUser) {
      return null; // User already exists
    }
    
    // Insert new user
    const result = db.prepare(
      'INSERT INTO users (username, password) VALUES (?, ?) RETURNING id, username'
    ).get(username, hashedPassword);
    
    return result as User;
  } catch (error) {
    console.error('Error creating user:', error);
    throw error;
  }
}

// Find user by username
export function findUserByUsername(username: string): User | null {
  try {
    const db = getDatabase();
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    return user || null;
  } catch (error) {
    console.error('Error finding user:', error);
    throw error;
  }
}

// Validate password
export async function validatePassword(user: User, password: string): Promise<boolean> {
  try {
    // If user has no password, validation fails
    if (!user.password) return false;
    
    // Compare passwords
    return await bcrypt.compare(password, user.password);
  } catch (error) {
    console.error('Error validating password:', error);
    return false;
  }
}

// Find user by ID (for session deserialization)
export function findUserById(id: number): User | null {
  try {
    const db = getDatabase();
    const user = db.prepare('SELECT id, username FROM users WHERE id = ?').get(id);
    return user || null;
  } catch (error) {
    console.error('Error finding user by ID:', error);
    throw error;
  }
} 