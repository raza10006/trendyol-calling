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
// ⚠️ WARNING: Authentication has been removed per user request.
// All API endpoints are accessible without credentials.
// This configuration is suitable only for:
// - Local development/testing
// - Single-user deployments
// - Isolated network environments
// DO NOT use in production without proper authentication!
export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Use default user for all requests (no authentication required)
    const devUserId = '00000000-0000-0000-0000-000000000001';
    const devEmail = 'user@dialflow.ai';
    
    // Ensure users_app record exists (upsert)
    const user = await ensureUserRecord(devUserId, devEmail);
    
    // Use the actual user ID from database (might be different if user already exists)
    req.userId = user.id;
    req.userEmail = user.email;
    
    return next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({ message: 'Server error' });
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
    
    // First check if user exists by ID
    let user = await storage.getUser(userId);
    
    if (!user) {
      // Check if user exists by email (in case someone created it with different ID)
      user = await storage.getUserByEmail(email);
      
      if (user) {
        // User exists with this email but different ID, just use it
        console.log('✅ Found existing user by email:', email);
        
        // Update phone number if needed
        if (user.twilioPhone !== '+19789499707') {
          user = await storage.updateUser(user.id, {
            twilioPhone: '+19789499707'
          });
          console.log('✅ Updated user phone number:', user.id);
        }
      } else {
        // Create new user
        user = await storage.createUser({
          id: userId,
          email: email,
          twilioPhone: '+19789499707', // Real registered ElevenLabs/Twilio number
          isActiveSubscriber: true,
          plan: 'pro',
        });
        console.log('✅ Created user record:', userId);
      }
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