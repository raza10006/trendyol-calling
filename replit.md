# VoiceFlow AI - AI Sales Calling Agent

## Overview

VoiceFlow AI is a production-ready SaaS platform that enables real estate and sales professionals to automate voice calling at scale. The platform integrates AI-powered voice agents with telephony services to conduct outbound sales calls, manage leads, and track campaign performance. Built as a subscription-based service ($100/month), it provides comprehensive lead management, campaign orchestration, and real-time analytics for sales teams.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: Next.js 14 with App Router for modern React development
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent design system
- **State Management**: TanStack Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **UI Components**: Radix UI primitives for accessible, headless components

### Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Database**: Supabase PostgreSQL with connection pooling
- **ORM**: Drizzle ORM for type-safe database operations
- **Authentication**: Clerk for user authentication and session management
- **API Design**: RESTful endpoints with middleware for auth and subscription validation

### Database Schema
- **Users**: Stores user accounts with subscription status and telephony settings
- **Leads**: Contact information with tagging and suppression list functionality
- **Campaigns**: Campaign configurations with AI agent settings and calling windows
- **Call Jobs**: Queue system for managing outbound calls with retry logic
- **Calls**: Call history and outcomes tracking
- **Suppression**: Do-not-call list management

### Authentication & Authorization
- **Primary Auth**: Clerk integration for user authentication
- **Session Management**: HTTP-only cookies with secure session handling
- **Route Protection**: Middleware-based authentication checks on API routes
- **Subscription Gating**: User subscription status validation for premium features

### Campaign Management System
- **Job Queue**: Database-driven job processing with status tracking
- **Concurrency Control**: Configurable concurrent call limits per campaign
- **Scheduling**: Time window restrictions for respectful calling hours
- **Retry Logic**: Automatic retry mechanisms for failed calls

## External Dependencies

### Payment Processing
- **Payoneer Checkout**: Hosted payment pages for subscription management
- **Webhook Integration**: Real-time subscription status updates via webhooks

### Telephony Services
- **Twilio**: Outbound calling, SMS messaging, and phone number provisioning
- **Number Management**: Dedicated phone numbers for each user account

### AI Voice Technology
- **ElevenLabs**: Real-time AI voice agents for conducting sales conversations
- **Agent Presets**: Pre-configured AI personalities and conversation flows

### Infrastructure Services
- **Supabase**: Managed PostgreSQL database with real-time capabilities
- **Database Connection**: Connection pooling for optimal performance
- **Environment Management**: Replit Secrets for secure configuration management

### Development Tools
- **Vite**: Fast development server and build tooling
- **TypeScript**: Type safety across frontend, backend, and shared code
- **Drizzle Kit**: Database migrations and schema management