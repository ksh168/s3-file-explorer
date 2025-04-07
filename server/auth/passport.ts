import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import { findUserByUsername, findUserById, validatePassword } from './users';
import type { User } from './users';

// Configure Passport.js
export function configurePassport() {
  // Local strategy for username/password authentication
  passport.use(new LocalStrategy(
    async (username, password, done) => {
      try {
        // Find user by username
        const user = findUserByUsername(username);
        
        // If user not found or password is invalid
        if (!user || !(await validatePassword(user, password))) {
          return done(null, false, { message: 'Incorrect username or password' });
        }
        
        // Authentication successful
        // Don't include password in the user object
        const { password: _, ...userWithoutPassword } = user;
        return done(null, userWithoutPassword);
      } catch (error) {
        return done(error);
      }
    }
  ));
  
  // Serialize user to the session
  passport.serializeUser((user: Express.User, done) => {
    done(null, (user as User).id);
  });
  
  // Deserialize user from the session
  passport.deserializeUser((id: number, done) => {
    try {
      const user = findUserById(id);
      done(null, user);
    } catch (error) {
      done(error);
    }
  });
  
  return passport;
} 