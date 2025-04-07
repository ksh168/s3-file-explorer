import { Router, Request, Response } from 'express';
import passport from 'passport';
import { createUser, findUserByUsername, validatePassword } from './users';
import type { User } from './users';
import bcrypt from 'bcrypt';
import { getDatabase } from '../db';

const router = Router();

// Login route
router.post('/login', (req: Request, res: Response, next) => {
  passport.authenticate('local', (err: Error | null, user: Express.User | false, info: { message: string } | undefined) => {
    if (err) {
      return next(err);
    }
    
    if (!user) {
      return res.status(401).json({ 
        message: 'Authentication failed', 
        details: info?.message || 'Invalid username or password' 
      });
    }
    
    req.login(user, (loginErr) => {
      if (loginErr) {
        return next(loginErr);
      }
      
      return res.json({ 
        message: 'Authentication successful', 
        user: { id: (user as User).id, username: (user as User).username } 
      });
    });
  })(req, res, next);
});

// Signup route
router.post('/signup', async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;
    
    // Validate input
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required' });
    }
    
    // Check if username is already taken
    const existingUser = findUserByUsername(username);
    if (existingUser) {
      return res.status(409).json({ message: 'Username already exists' });
    }
    
    // Create new user
    const newUser = await createUser(username, password);
    
    if (!newUser) {
      return res.status(500).json({ message: 'Failed to create user' });
    }
    
    // Automatically log in the new user
    req.login(newUser, (err) => {
      if (err) {
        return res.status(500).json({ message: 'Login failed after signup', error: err.message });
      }
      
      return res.status(201).json({ 
        message: 'User created successfully', 
        user: { id: newUser.id, username: newUser.username } 
      });
    });
  } catch (error) {
    console.error('Error in signup route:', error);
    res.status(500).json({ 
      message: 'Signup failed', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

// Change password route
router.post('/change-password', async (req: Request, res: Response) => {
  try {
    // Check if user is authenticated
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: 'Not authenticated' });
    }
    
    const { currentPassword, newPassword } = req.body;
    
    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }
    
    // Get the user
    const user = findUserByUsername((req.user as User).username);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Verify current password
    const isPasswordValid = await validatePassword(user, currentPassword);
    
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }
    
    // Hash the new password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);
    
    // Update the password in the database
    const db = getDatabase();
    db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashedPassword, user.id);
    
    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ 
      message: 'Failed to change password', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

// Logout route
router.post('/logout', (req: Request, res: Response) => {
  req.logout((err) => {
    if (err) {
      return res.status(500).json({ message: 'Logout failed', error: err.message });
    }
    
    res.json({ message: 'Logged out successfully' });
  });
});

// Get current user
router.get('/me', (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: 'Not authenticated' });
  }
  
  res.json({ user: req.user });
});

export default router; 