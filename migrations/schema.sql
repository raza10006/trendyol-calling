-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users_app (
  id UUID PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  plan TEXT DEFAULT 'free',
  is_active_subscriber BOOLEAN DEFAULT false,
  booking_link TEXT,
  twilio_phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Leads table
CREATE TABLE leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users_app(id) ON DELETE CASCADE,
  name TEXT,
  phone TEXT NOT NULL,
  notes TEXT,
  tags TEXT[],
  suppressed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX leads_user_idx ON leads(user_id);
CREATE INDEX leads_phone_idx ON leads(phone);

-- Campaigns table
CREATE TABLE campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users_app(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  agent_preset_id TEXT,
  system_prompt TEXT,
  max_concurrency INT DEFAULT 5,
  window_start TIME DEFAULT '09:00',
  window_end TIME DEFAULT '18:00',
  status TEXT CHECK (status IN ('draft','running','paused','completed')) DEFAULT 'draft',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX campaigns_user_idx ON campaigns(user_id);

-- Call jobs table
CREATE TABLE call_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES leads(id) ON DELETE CASCADE,
  status TEXT CHECK (status IN ('pending','dialing','live','completed','failed','scheduled')) DEFAULT 'pending',
  attempts INT DEFAULT 0,
  last_error TEXT,
  scheduled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX call_jobs_campaign_idx ON call_jobs(campaign_id);
CREATE INDEX call_jobs_status_idx ON call_jobs(status);

-- Calls table
CREATE TABLE calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID REFERENCES call_jobs(id) ON DELETE CASCADE,
  twilio_call_sid TEXT,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  outcome TEXT,
  recording_url TEXT,
  transcript_text TEXT,
  disposition TEXT CHECK (disposition IN ('interested','callback','not_interested','bad_number','voicemail')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Suppression table
CREATE TABLE suppression (
  user_id UUID REFERENCES users_app(id) ON DELETE CASCADE,
  phone TEXT,
  PRIMARY KEY(user_id, phone)
);

-- Insert sample data (for development only)
INSERT INTO users_app (id, email, plan, is_active_subscriber, twilio_phone) VALUES 
('550e8400-e29b-41d4-a716-446655440000', 'john@example.com', 'pro', true, '+15551234567');

INSERT INTO leads (user_id, name, phone, tags) VALUES 
('550e8400-e29b-41d4-a716-446655440000', 'Sarah Johnson', '+15551234567', ARRAY['Hot Lead']),
('550e8400-e29b-41d4-a716-446655440000', 'Michael Chen', '+15559876543', ARRAY['Follow Up']),
('550e8400-e29b-41d4-a716-446655440000', 'Lisa Rodriguez', '+15554567890', ARRAY['Cold Lead']);

INSERT INTO campaigns (user_id, name, status, system_prompt) VALUES 
('550e8400-e29b-41d4-a716-446655440000', 'Real Estate Outreach', 'running', 'You are a professional real estate assistant. Qualify leads and book appointments.'),
('550e8400-e29b-41d4-a716-446655440000', 'Solar Sales Follow-up', 'paused', 'You are a solar energy consultant. Follow up on previous inquiries.'),
('550e8400-e29b-41d4-a716-446655440000', 'Insurance Prospects', 'draft', 'You are an insurance advisor. Qualify prospects for life insurance.');
