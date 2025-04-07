import { Request, Response, NextFunction } from 'express';

// Middleware to check if user is authenticated
export function isAuthenticated(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated()) {
    return next();
  }
  
  // If not authenticated, respond with 401 Unauthorized
  res.status(401).json({ message: 'Unauthorized' });
}

// Middleware to check if request is from an authenticated API client
export function apiAuthentication(req: Request, res: Response, next: NextFunction) {
  // Skip authentication for login and signup routes
  if (req.path === '/api/auth/login' || req.path === '/api/auth/signup') {
    return next();
  }
  
  // Check if user is authenticated
  if (req.isAuthenticated()) {
    return next();
  }
  
  // If not authenticated, respond with 401 Unauthorized
  res.status(401).json({ message: 'Unauthorized' });
} 