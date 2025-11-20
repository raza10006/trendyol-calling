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
    req.userId = devUserId;
    req.userEmail = 'user@dialflow.ai';
    
    // Ensure users_app record exists (upsert)
    await ensureUserRecord(devUserId, 'user@dialflow.ai');
    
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
    
    // Check if user exists by ID
    let user = await storage.getUser(userId);
    
    if (!user) {
      // Try to create new user
      try {
        user = await storage.createUser({
          id: userId,
          email: email,
          twilioPhone: '+19789499707', // Real registered ElevenLabs/Twilio number
          isActiveSubscriber: true,
          plan: 'pro',
        });
        console.log('✅ Created user record:', userId);
      } catch (createError: any) {
        // If user creation fails due to duplicate email, try to fetch by ID again
        // (another process might have created it)
        if (createError.code === '23505') {
          user = await storage.getUser(userId);
          if (!user) {
            // User still doesn't exist, re-throw the error
            throw createError;
          }
          console.log('✅ User record already exists:', userId);
        } else {
          throw createError;
        }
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