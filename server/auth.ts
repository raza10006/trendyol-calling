import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { supabase, supabaseAdmin } from './supabase';

// Extend Express Request type to include user info
declare global {
  namespace Express {
    interface Request {
      userId: string;
      userEmail: string;
      user?: any;
    }
  }
}

// Middleware to verify Supabase JWT and set user info
export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const token = authHeader.split(' ')[1];
    
    // Handle development mode with mock auth
    if (token === 'dev-token') {
      // Mock user for development (using a valid UUID)
      const devUserId = '00000000-0000-0000-0000-000000000001';
      req.userId = devUserId;
      req.userEmail = 'john@example.com';
      
      // Ensure users_app record exists (upsert)
      await ensureUserRecord(devUserId, 'john@example.com');
      
      return next();
    }
    
    // Verify JWT token with Supabase in production
    if (!supabase) {
      return res.status(401).json({ message: 'Authentication not configured' });
    }
    
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }

    // Set user info on request
    req.userId = user.id;
    req.userEmail = user.email!;
    
    // Ensure users_app record exists (upsert)
    await ensureUserRecord(user.id, user.email!);
    
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(401).json({ message: 'Authentication failed' });
  }
};

// Middleware for free trial mode - bypass subscription checks
export const requireActiveSubscription = async (req: Request, res: Response, next: NextFunction) => {
  // TODO(payments): reinstate subscription checks when Payoneer is integrated
  const freeTrialMode = process.env.FREE_TRIAL_MODE === 'true';
  
  if (freeTrialMode) {
    // In free trial mode, all authenticated users have access
    return next();
  }

  try {
    // TODO(payments): check is_active_subscriber in users_app table
    // For now, everyone gets access
    next();
  } catch (error) {
    console.error('Subscription verification error:', error);
    res.status(500).json({ message: 'Failed to verify subscription' });
  }
};

// Helper function to ensure user record exists in storage
async function ensureUserRecord(userId: string, email: string) {
  try {
    const { storage } = await import('./storage');
    
    // Check if user exists
    let user = await storage.getUser(userId);
    
    if (!user) {
      // Create new user  
      user = await storage.createUser({
        id: userId,
        email: email,
        twilioPhone: '+19789499707', // Real registered ElevenLabs/Twilio number
        isActiveSubscriber: true,
        plan: 'pro',
      });
      console.log('✅ Created user record:', userId);
    } else if (user.twilioPhone !== '+19789499707') {
      // Update existing user with correct phone number
      user = await storage.updateUser(userId, {
        twilioPhone: '+19789499707'
      });
      console.log('✅ Updated user record with correct phone number:', userId);
    }
    
    return user;
  } catch (error) {
    console.error('Error in ensureUserRecord:', error);
    throw error;
  }
}