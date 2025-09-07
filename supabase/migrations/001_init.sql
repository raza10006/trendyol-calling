-- DialFlow.ai Database Schema
-- Initial migration for Supabase

-- Users table (maps to Supabase auth.users)
create table users_app (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  plan text default 'free',
  is_active_subscriber boolean default true, -- Always true in free trial mode
  booking_link text,                         -- Calendly/booking URL
  twilio_phone text,                        -- allocated caller ID
  tz text default 'UTC',
  created_at timestamptz default now()
);

-- Enable RLS (Row Level Security)
alter table users_app enable row level security;

-- RLS Policy: Users can only access their own data
create policy "Users can access own data" 
  on users_app for all 
  using (auth.uid() = id);

-- Leads table
create table leads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users_app(id) on delete cascade,
  name text,
  phone text not null,
  notes text,
  tags text[],
  suppressed boolean default false,
  created_at timestamptz default now()
);

create index leads_user_idx on leads(user_id);
create index leads_phone_idx on leads(phone);

-- Enable RLS
alter table leads enable row level security;

-- RLS Policy: Users can only access their own leads
create policy "Users can access own leads" 
  on leads for all 
  using (auth.uid() = user_id);

-- Campaigns table
create table campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users_app(id) on delete cascade,
  name text not null,
  agent_preset_id text,
  system_prompt text,
  max_concurrency int default 5,
  window_start time default '09:00',
  window_end time default '18:00',
  status text check (status in ('draft','running','paused','completed')) default 'draft',
  created_at timestamptz default now()
);

create index campaigns_user_idx on campaigns(user_id);

-- Enable RLS
alter table campaigns enable row level security;

-- RLS Policy: Users can only access their own campaigns
create policy "Users can access own campaigns" 
  on campaigns for all 
  using (auth.uid() = user_id);

-- Call jobs queue table
create table call_jobs (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references campaigns(id) on delete cascade,
  lead_id uuid references leads(id) on delete cascade,
  status text check (status in ('pending','dialing','live','completed','failed','scheduled')) default 'pending',
  attempts int default 0,
  last_error text,
  scheduled_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index call_jobs_campaign_idx on call_jobs(campaign_id);
create index call_jobs_status_idx on call_jobs(status);
create index call_jobs_scheduled_idx on call_jobs(scheduled_at) where status = 'scheduled';

-- Enable RLS
alter table call_jobs enable row level security;

-- RLS Policy: Users can access call jobs for their campaigns
create policy "Users can access own call jobs" 
  on call_jobs for all 
  using (
    exists (
      select 1 from campaigns c 
      where c.id = call_jobs.campaign_id 
      and c.user_id = auth.uid()
    )
  );

-- Calls table (actual call records)
create table calls (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references call_jobs(id) on delete cascade,
  provider_session_id text,              -- elevenlabs/twilio session id
  twilio_call_sid text,
  started_at timestamptz,
  ended_at timestamptz,
  outcome text,                          -- answered, busy, no-answer, voicemail, failed
  recording_url text,
  transcript_text text,
  disposition text check (disposition in ('interested','callback','not_interested','bad_number','voicemail')),
  created_at timestamptz default now()
);

create index calls_job_idx on calls(job_id);
create index calls_outcome_idx on calls(outcome);
create index calls_disposition_idx on calls(disposition);

-- Enable RLS
alter table calls enable row level security;

-- RLS Policy: Users can access calls for their campaigns
create policy "Users can access own calls" 
  on calls for all 
  using (
    exists (
      select 1 from call_jobs cj 
      join campaigns c on c.id = cj.campaign_id
      where cj.id = calls.job_id 
      and c.user_id = auth.uid()
    )
  );

-- Suppression list (do-not-call)
create table suppression (
  user_id uuid references users_app(id) on delete cascade,
  phone text,
  created_at timestamptz default now(),
  primary key(user_id, phone)
);

-- Enable RLS
alter table suppression enable row level security;

-- RLS Policy: Users can only access their own suppression list
create policy "Users can access own suppression" 
  on suppression for all 
  using (auth.uid() = user_id);

-- Function to handle new user creation
create or replace function public.handle_new_user() 
returns trigger 
language plpgsql 
security definer set search_path = public
as $$
begin
  insert into public.users_app (id, email, plan, is_active_subscriber)
  values (new.id, new.email, 'free', true); -- Free trial mode: always active
  return new;
end;
$$;

-- Trigger to automatically create users_app row on auth signup
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();