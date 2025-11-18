# Mashreq Dubai Outbound Caller

## Overview

This is a simplified single-page demonstration portal for Mashreq Bank's AI outbound calling capability. The application allows users to enter a phone number and receive a call from an ElevenLabs AI agent representing Mashreq Dubai. After the call completes, users can view the full conversation transcript and summary directly in the interface.

**Last Updated**: November 18, 2025

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

**November 18, 2025** - Fixed ElevenLabs API Integration
- Updated to use official ElevenLabs Twilio API endpoints
- Fixed outbound call endpoint: POST /v1/convai/twilio/outbound-call
- Fixed status endpoint: GET /v1/agents/conversations/{conversationId}
- Fixed transcript endpoint: GET /v1/agents/conversations/{conversationId}/transcript
- Added comprehensive debug logging for all API calls
- Requires three environment variables: ELEVENLABS_API_KEY, ELEVENLABS_AGENT_ID, ELEVENLABS_PHONE_NUMBER_ID

**November 18, 2025** - Major Simplification
- Removed all Supabase, database, and authentication dependencies
- Removed multi-user, campaign management, and lead tracking features
- Simplified to single-page demo portal focused on outbound calling only
- Created minimal backend API with three endpoints for call management
- Implemented Mashreq-branded UI with bilingual support (English/Arabic)

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with Vite for fast development
- **Styling**: Tailwind CSS with shadcn/ui component library
- **State Management**: React hooks (useState, useEffect) for local state
- **Routing**: Single-page application (no routing needed)
- **UI Components**: Radix UI primitives for accessible components

### Backend Architecture
- **Runtime**: Node.js with Express.js server
- **API Design**: Three minimal RESTful endpoints for call management
- **No Database**: Stateless API calls directly to ElevenLabs
- **No Authentication**: Public demo portal with no user accounts

### API Endpoints

1. **POST /api/outbound-call**
   - Initiates an outbound call via ElevenLabs Twilio integration
   - Accepts: `{ countryCode, phoneNumber }`
   - Uses: `POST https://api.elevenlabs.io/v1/convai/twilio/outbound-call`
   - Payload: `{ agent_id, agent_phone_number_id, to_number }`
   - Returns: `{ success, conversationId, initialStatus }`

2. **GET /api/call-status/:conversationId**
   - Polls current call status from ElevenLabs
   - Uses: `GET https://api.elevenlabs.io/v1/agents/conversations/{conversationId}`
   - Returns: `{ status, rawStatus }`
   - Status values: idle, dialing, ringing, in_progress, completed, no_answer, error

3. **GET /api/transcription/:conversationId**
   - Retrieves call transcript and summary after completion
   - Uses: `GET https://api.elevenlabs.io/v1/agents/conversations/{conversationId}/transcript`
   - Returns: `{ summary, messages[], durationSeconds, startedAt, endedAt }`

## External Dependencies

### AI Voice Technology
- **ElevenLabs**: Conversational AI agent for conducting calls
- **API Integration**: Direct API calls for outbound calling, status polling, and transcript retrieval
- **Agent Configuration**: Hard-coded agent ID from environment variable

### Infrastructure Services
- **Replit Secrets**: Secure storage for ELEVENLABS_API_KEY and ELEVENLABS_AGENT_ID

### Development Tools
- **Vite**: Fast development server and build tooling
- **TypeScript**: Type safety across frontend and backend
- **Express**: Minimal web server for API endpoints

## Project Structure

```
server/
  index.ts          - Express server setup and startup
  routes.ts         - API endpoints for outbound calling
  vite.ts           - Vite development server integration

client/
  src/
    pages/
      MashreqOutboundPage.tsx  - Main single-page UI
    components/ui/             - shadcn/ui components
    App.tsx                    - Root application component
    index.css                  - Global styles
```

## Environment Variables

Required secrets (stored in Replit Secrets):
- `ELEVENLABS_API_KEY` - ElevenLabs API authentication key
- `ELEVENLABS_AGENT_ID` - ElevenLabs conversational agent ID
- `ELEVENLABS_PHONE_NUMBER_ID` - Twilio phone number ID (imported into ElevenLabs)

Optional:
- `PORT` - Server port (defaults to 5000)

**Note**: The phone number must be a Twilio number that has been imported into your ElevenLabs account.

## User Flow

1. User lands on the Mashreq-branded page
2. User selects country code and enters phone number
3. User clicks "Receive Call" button
4. Backend initiates call via ElevenLabs API
5. Frontend polls call status every 2 seconds
6. Status badge updates: Dialing → Ringing → In Progress → Completed
7. When completed, transcript and summary automatically appear
8. User can initiate another call (previous transcript clears)

## Branding

- **Primary Color**: Mashreq Orange (#FF6B35)
- **Background**: Soft peach gradient (#FFF8F0 to #FFE8D6)
- **Logo**: Mashreq NEO logo displayed in header
- **Language**: Bilingual interface (English primary, Arabic subtitle)
