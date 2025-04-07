import { getDatabase } from '../db';
import { createUser, findUserByUsername } from './users';
import bcrypt from 'bcrypt';

/**
 * Setup the initial admin user if no users exist in the database
 */
export async function setupInitialUser() {
  try {
    const defaultUsername = process.env.DEFAULT_ADMIN_USERNAME || 'admin';
    const defaultPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'password';
    
    // Check if users table is empty
    const db = getDatabase();
    const usersCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
    
    if (usersCount.count === 0) {
      console.log('Creating initial admin user...');
      
      // Create the admin user
      const user = await createUser(defaultUsername, defaultPassword);
      
      if (user) {
        console.log(`Initial admin user created with username: ${defaultUsername}`);
        console.log('Please change the password after first login!');
      } else {
        console.error('Failed to create initial admin user');
      }
    }
  } catch (error) {
    console.error('Error setting up initial user:', error);
  }
}