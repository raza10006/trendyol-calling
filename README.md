# VoiceFlow AI - AI Sales Calling Agent

A production-ready SaaS platform for AI-powered sales calling at scale. Built with Next.js, Express, and integrates with ElevenLabs, Twilio, and Payoneer.

## Features

- 🤖 **AI Voice Agents**: ElevenLabs real-time calling with custom prompts
- 📞 **Twilio Integration**: Outbound calling and SMS with dedicated numbers
- 💰 **Subscription Billing**: Payoneer Checkout integration ($100/mo)
- 📊 **Lead Management**: CSV import, tagging, and suppression lists
- 🎯 **Campaign Management**: Multi-campaign orchestration with concurrency limits
- 📈 **Real-time Analytics**: Live call monitoring and detailed reporting
- 🔒 **Enterprise Security**: Clerk authentication with subscription gating

## Tech Stack

### Frontend
- Next.js 14 (App Router)
- React + TypeScript
- Tailwind CSS + shadcn/ui
- TanStack Query
- Wouter (routing)

### Backend
- Express.js + TypeScript
- Supabase PostgreSQL
- Drizzle ORM

### Integrations
- **Auth**: Clerk
- **Payments**: Payoneer Checkout
- **Telephony**: Twilio (calls + SMS)
- **AI Voice**: ElevenLabs
- **Database**: Supabase

## Setup

### 1. Database Setup

1. Create a [Supabase project](https://supabase.com/dashboard/projects)
2. Go to "Connect" → "Connection string" → "Transaction pooler"
3. Copy the URI and replace `[YOUR-PASSWORD]` with your database password
4. Add to Replit Secrets as `DATABASE_URL`
5. Run the migration:
   ```bash
   npm run db:push
   ```

### 2. Environment Variables

Add these to your Replit Secrets:

```bash
# Database
DATABASE_URL=postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-ID].supabase.co:5432/postgres

# Clerk Auth
CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# Payoneer
PAYONEER_MERCHANT_ID=your-merchant-id
PAYONEER_API_KEY=your-api-key
PAYONEER_WEBHOOK_SECRET=your-webhook-secret

# Twilio
TWILIO_ACCOUNT_SID=your-account-sid
TWILIO_AUTH_TOKEN=your-auth-token
TWILIO_MESSAGING_SERVICE_SID=your-messaging-service-sid

# ElevenLabs
ELEVENLABS_API_KEY=your-api-key
ELEVENLABS_AGENT_ID=your-default-agent-id

# App URLs
APP_BASE_URL=https://your-replit-url
MAX_CONCURRENCY=20
ADMIN_SECRET=your-admin-secret
