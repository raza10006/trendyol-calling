import { Express } from "express";
import { createServer, type Server } from "http";
import crypto from "crypto";
import multer from "multer";
import Papa from "papaparse";
import twilio from "twilio";
import { requireAuth, requireActiveSubscription } from "./auth";
import { dispatcher } from "./dispatcher";
import { storage } from "./storage";

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  }
});

// Normalize phone to E.164 format
function normalizePhone(phone: string): string {
  // Remove all non-digit characters except +
  const cleaned = phone.replace(/[^\d+]/g, '');
  
  // If it starts with +, keep it as is
  if (cleaned.startsWith('+')) {
    return cleaned;
  }
  
  // If it's 10 digits, assume US number
  if (cleaned.length === 10) {
    return `+1${cleaned}`;
  }
  
  // If it's 11 digits and starts with 1, assume US number
  if (cleaned.length === 11 && cleaned.startsWith('1')) {
    return `+${cleaned}`;
  }
  
  // Otherwise, add + if not present
  return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Health check
  app.get("/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Debug diagnostics endpoint
  app.get('/api/debug/diagnostics', requireAuth, async (req, res) => {
    const DEBUG_DIAGNOSTICS = process.env.DEBUG_DIAGNOSTICS === 'true';
    
    try {
      // Environment checks
      const env = {
        SUPABASE_URL: !!process.env.SUPABASE_URL,
        TWILIO_ACCOUNT_SID: !!process.env.TWILIO_ACCOUNT_SID,
        TWILIO_AUTH_TOKEN: !!process.env.TWILIO_AUTH_TOKEN,
        ELEVENLABS_API_KEY: !!process.env.ELEVENLABS_API_KEY,
        ELEVENLABS_AGENT_ID: !!process.env.ELEVENLABS_AGENT_ID,
        ELEVENLABS_WEBHOOK_SECRET: !!process.env.ELEVENLABS_WEBHOOK_SECRET,
        DEBUG_DIAGNOSTICS
      };

      // Twilio connectivity check
      let twilioStatus = { canFetchAccount: false, error: null as string | null };
      if (env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN) {
        try {
          const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
          await twilioClient.api.v2010.accounts(process.env.TWILIO_ACCOUNT_SID).fetch();
          twilioStatus.canFetchAccount = true;
          if (DEBUG_DIAGNOSTICS) {
            console.log('✅ Twilio account fetch successful');
          }
        } catch (error: any) {
          twilioStatus.error = error.message;
          if (DEBUG_DIAGNOSTICS) {
            console.log('❌ Twilio account fetch failed:', error.message);
          }
        }
      }

      // ElevenLabs connectivity check
      let elevenLabsStatus = { canAuth: false, error: null as string | null };
      if (env.ELEVENLABS_API_KEY) {
        try {
          const response = await fetch('https://api.elevenlabs.io/v1/user', {
            headers: {
              'xi-api-key': process.env.ELEVENLABS_API_KEY!,
            },
          });
          elevenLabsStatus.canAuth = response.ok;
          if (!response.ok) {
            const errorText = await response.text();
            elevenLabsStatus.error = `HTTP ${response.status}: ${errorText}`;
          }
          if (DEBUG_DIAGNOSTICS) {
            console.log('🎙️ ElevenLabs auth check:', response.status, response.ok ? 'OK' : await response.text());
          }
        } catch (error: any) {
          elevenLabsStatus.error = error.message;
          if (DEBUG_DIAGNOSTICS) {
            console.log('❌ ElevenLabs auth failed:', error.message);
          }
        }
      }

      // Get dispatcher status
      const pendingJobs = await storage.getPendingCallJobs(10);
      
      // Get current user for Twilio number check
      const user = await storage.getUser(req.userId!);
      
      res.json({
        timestamp: new Date().toISOString(),
        env,
        twilio: {
          canFetchAccount: twilioStatus.canFetchAccount,
          error: twilioStatus.error,
          userHasFromNumber: !!user?.twilioPhone,
          userFromNumber: user?.twilioPhone || null
        },
        elevenlabs: {
          canAuth: elevenLabsStatus.canAuth,
          error: elevenLabsStatus.error
        },
        webhooks: {
          agentEventsUrl: `${process.env.REPLIT_DOMAINS ? 'https://dialflow-ai.replit.app' : 'http://localhost:5000'}/api/webhooks/agent-events`
        },
        dispatcher: {
          pendingJobs: pendingJobs.length,
          nextEligibleJob: pendingJobs[0] || null
        }
      });
    } catch (error: any) {
      console.error('Diagnostics error:', error);
      res.status(500).json({ error: 'Diagnostics failed', details: error.message });
    }
  });

  // Twilio test call endpoint
  app.post('/api/debug/twilio-test-call', requireAuth, async (req, res) => {
    const DEBUG_DIAGNOSTICS = process.env.DEBUG_DIAGNOSTICS === 'true';
    const { to } = req.body;
    
    if (!to) {
      return res.status(400).json({ error: 'Phone number "to" is required' });
    }

    try {
      // Get user's Twilio number or use default
      const user = await storage.getUser(req.userId!);
      const fromNumber = user?.twilioPhone || process.env.TWILIO_TEST_FROM;
      
      if (!fromNumber) {
        return res.status(400).json({ 
          error: 'No FROM number available. User needs allocated Twilio number or TWILIO_TEST_FROM env var' 
        });
      }

      // Ensure phone is E.164 format
      const toE164 = normalizePhone(to);
      
      if (DEBUG_DIAGNOSTICS) {
        console.log('🧪 Twilio test call:', { from: fromNumber, to: toE164 });
      }

      const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
      
      const call = await twilioClient.calls.create({
        from: fromNumber,
        to: toE164,
        twiml: `<Response>
          <Say voice="alice">This is a DialFlow test call from Twilio. If you can hear this, outbound calling is working properly.</Say>
        </Response>`,
        statusCallback: `${process.env.REPLIT_DOMAINS ? 'https://dialflow-ai.replit.app' : 'http://localhost:5000'}/api/webhooks/twilio-status`,
        statusCallbackEvent: ['initiated', 'ringing', 'answered', 'completed']
      });

      if (DEBUG_DIAGNOSTICS) {
        console.log('✅ Twilio test call created:', call.sid);
      }

      res.json({
        success: true,
        sid: call.sid,
        statusUrl: `https://console.twilio.com/us1/develop/phone-numbers/manage/incoming/${call.sid}`,
        from: fromNumber,
        to: toE164
      });
    } catch (error: any) {
      if (DEBUG_DIAGNOSTICS) {
        console.error('❌ Twilio test call failed:', error);
      }
      
      // Parse common Twilio errors
      let userError = error.message;
      if (error.code === 21219) {
        userError = 'Trial account: Verify this phone number in Twilio Console first';
      } else if (error.code === 21421) {
        userError = 'Invalid TO number or not verified for trial account';
      } else if (error.code === 21212) {
        userError = 'Invalid FROM number - check Twilio phone number';
      }
      
      res.status(400).json({
        error: 'Twilio test call failed',
        details: userError,
        twilioCode: error.code || null
      });
    }
  });

  // ElevenLabs webhook endpoint
  app.post("/api/webhooks/agent-events", async (req, res) => {
    try {
      const signature = req.headers['elevenlabs-signature'] as string;
      const webhookSecret = process.env.ELEVENLABS_WEBHOOK_SECRET;

      if (!webhookSecret) {
        console.error('❌ ELEVENLABS_WEBHOOK_SECRET not configured');
        return res.status(500).json({ error: 'Webhook secret not configured' });
      }

      // Verify webhook signature
      const body = JSON.stringify(req.body);
      const expectedSignature = crypto.createHmac('sha256', webhookSecret)
        .update(body)
        .digest('hex');

      if (signature !== expectedSignature) {
        console.error('❌ Invalid webhook signature');
        return res.status(401).json({ error: 'Invalid signature' });
      }

      const event = req.body;
      console.log('🔔 ElevenLabs webhook event:', event.type, event);

      // Process different event types
      switch (event.type) {
        case 'conversation.started':
          await handleConversationStarted(event);
          break;
        case 'conversation.ended':
          await handleConversationEnded(event);
          break;
        case 'conversation.failed':
          await handleConversationFailed(event);
          break;
        default:
          console.log('📨 Unhandled webhook event type:', event.type);
      }

      res.json({ success: true });
    } catch (error) {
      console.error('❌ Webhook processing error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  async function handleConversationStarted(event: any) {
    try {
      console.log('🚀 Conversation started:', event.conversation_id);
      
      // Update call record with conversation ID and start time
      const call = await storage.updateCallByConversationId(event.conversation_id, {
        startedAt: new Date(),
        outcome: 'in_progress'
      });
      
      console.log('✅ Call record updated for conversation start');
    } catch (error) {
      console.error('❌ Error handling conversation started:', error);
    }
  }

  async function handleConversationEnded(event: any) {
    try {
      console.log('🏁 Conversation ended:', event.conversation_id);
      
      // Update call record with end time and final outcome
      const call = await storage.updateCallByConversationId(event.conversation_id, {
        endedAt: new Date(),
        outcome: event.outcome || 'completed',
        duration: event.duration,
        cost: event.cost?.toString(),
        transcriptText: event.transcript
      });
      
      console.log('✅ Call record updated for conversation end');
    } catch (error) {
      console.error('❌ Error handling conversation ended:', error);
    }
  }

  async function handleConversationFailed(event: any) {
    try {
      console.log('💥 Conversation failed:', event.conversation_id);
      
      // Update call record with failure information
      const call = await storage.updateCallByConversationId(event.conversation_id, {
        endedAt: new Date(),
        outcome: 'failed',
        transcriptText: event.error_message
      });
      
      console.log('✅ Call record updated for conversation failure');
    } catch (error) {
      console.error('❌ Error handling conversation failed:', error);
    }
  }

  // A4: Admin diagnostics endpoint
  // Test ElevenLabs call directly
  app.post("/api/admin/test-call", requireAuth, async (req, res) => {
    try {
      const { phone = "+15551234567" } = req.body;
      
      const elevenLabsApiKey = process.env.ELEVENLABS_API_KEY;
      const agentId = process.env.ELEVENLABS_AGENT_ID;
      
      console.log('🧪 Testing ElevenLabs call to:', phone);
      console.log('📞 Agent ID:', agentId);
      console.log('🔑 API Key configured:', !!elevenLabsApiKey);

      const payload = {
        agent_id: agentId,
        customer_phone: phone,
        agent_phone: "+15559999999"
      };

      console.log('📡 Test payload:', JSON.stringify(payload, null, 2));

      const response = await fetch('https://api.elevenlabs.io/v1/convai/conversations/phone', {
        method: 'POST',
        headers: {
          'xi-api-key': elevenLabsApiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      console.log(`🌐 ElevenLabs response: ${response.status}`);
      
      const responseText = await response.text();
      console.log(`📄 Response body:`, responseText);

      if (!response.ok) {
        return res.json({ 
          success: false, 
          error: responseText,
          status: response.status
        });
      }

      const result = JSON.parse(responseText);
      console.log('✅ ElevenLabs call successful!');
      
      res.json({ 
        success: true, 
        response: result,
        message: `Real ElevenLabs call initiated to ${phone}!` 
      });

    } catch (error) {
      console.error('🔥 Test call error:', error);
      res.json({ success: false, error: error.message });
    }
  });

  app.get("/api/admin/metrics", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      // Get campaigns stats
      const campaigns = await storage.getCampaigns(req.userId);
      const runningCampaigns = campaigns.filter(c => c.status === 'running').length;
      const pausedCampaigns = campaigns.filter(c => c.status === 'paused').length;

      // Get jobs stats (simplified for memory storage)
      let pendingJobs = 0;
      let dialingJobs = 0;
      let liveJobs = 0;
      let completedJobs = 0;
      let failedJobs = 0;

      // Get active calls (simplified estimate)
      const activeCalls = Math.min(3, runningCampaigns * 2); // Mock estimate

      // Check if services are configured
      const twilioConfigured = !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN);
      const elevenLabsConfigured = !!(process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_AGENT_ID);

      const metrics = {
        dispatcher: {
          tickActive: true,
          lastTickAt: new Date().toISOString(),
          activeCalls
        },
        campaigns: {
          running: runningCampaigns,
          paused: pausedCampaigns
        },
        jobs: {
          pending: pendingJobs,
          dialing: dialingJobs,
          live: liveJobs,
          completed: completedJobs,
          failed: failedJobs
        },
        twilioConfigured,
        elevenLabsConfigured
      };

      res.json(metrics);
    } catch (error) {
      console.error('Admin metrics error:', error);
      res.status(500).json({ message: "Failed to fetch admin metrics" });
    }
  });

  // User endpoints
  app.get("/api/users/me", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const user = await storage.getUser(req.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error('Get user error:', error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.post("/api/users/booking-link", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const { booking_link } = req.body;
      
      if (!booking_link) {
        return res.status(400).json({ message: "Booking link is required" });
      }

      const updatedUser = await storage.updateUser(req.userId, { booking_link });
      res.json(updatedUser);
    } catch (error) {
      console.error('Update booking link error:', error);
      res.status(500).json({ message: "Failed to update booking link" });
    }
  });

  // Phone number allocation
  app.post("/api/numbers/allocate", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const twilioSid = process.env.TWILIO_ACCOUNT_SID;
      const twilioToken = process.env.TWILIO_AUTH_TOKEN;
      
      if (!twilioSid || !twilioToken) {
        return res.status(500).json({ message: "Twilio configuration missing" });
      }

      // This would integrate with Twilio's actual API to purchase/allocate a number
      const phoneNumber = "+15551234567"; // Mock for now
      
      await storage.updateUser(req.userId, {
        twilio_phone: phoneNumber
      });

      res.json({ phoneNumber });
    } catch (error) {
      res.status(500).json({ message: "Failed to allocate phone number" });
    }
  });

  // Leads endpoints
  app.get("/api/leads", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = (page - 1) * limit;
      const search = req.query.search as string;

      let leads = await storage.getLeads(req.userId, limit, offset);

      // Apply search filter if provided
      if (search) {
        const searchLower = search.toLowerCase();
        leads = leads.filter(lead => 
          lead.name.toLowerCase().includes(searchLower) || 
          lead.phone.includes(search)
        );
      }

      res.json(leads || []);
    } catch (error) {
      console.error('Get leads error:', error);
      res.status(500).json({ message: "Failed to fetch leads" });
    }
  });

  app.post("/api/leads/import", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const { leads: leadsData } = req.body;
      
      if (!Array.isArray(leadsData)) {
        return res.status(400).json({ message: "Invalid leads data" });
      }

      // Normalize phone numbers to E.164 format
      const normalizePhone = (phone: string): string => {
        // Remove all non-digit characters except +
        const cleaned = phone.replace(/[^\d+]/g, '');
        
        // If it starts with +, keep it as is
        if (cleaned.startsWith('+')) {
          return cleaned;
        }
        
        // If it's 10 digits, assume US number
        if (cleaned.length === 10) {
          return `+1${cleaned}`;
        }
        
        // If it's 11 digits and starts with 1, assume US number
        if (cleaned.length === 11 && cleaned.startsWith('1')) {
          return `+${cleaned}`;
        }
        
        // Otherwise, add + if not present
        return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
      };

      const processedLeads = leadsData.map(lead => ({
        id: crypto.randomUUID(),
        user_id: req.userId,
        name: lead.name || 'Unknown',
        phone: normalizePhone(lead.phone || ''),
        notes: lead.notes || '',
        tags: Array.isArray(lead.tags) ? lead.tags : (lead.tags ? [lead.tags] : []),
        suppressed: false,
        created_at: new Date(),
        updated_at: new Date()
      }));

      const createdLeads = await storage.createLeads(processedLeads);

      res.json({ imported: createdLeads.length, leads: createdLeads });
    } catch (error) {
      console.error('Import leads error:', error);
      res.status(500).json({ message: "Failed to import leads" });
    }
  });

  // A1: CSV Import API (multipart)
  app.post("/api/leads/import-file", requireAuth, requireActiveSubscription, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const csvText = req.file.buffer.toString('utf-8');
      
      // Parse CSV with Papa Parse
      const results = Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
        transformHeader: (header) => header.toLowerCase().trim()
      });

      if (results.errors.length > 0) {
        return res.status(400).json({ 
          message: "CSV parsing error", 
          errors: results.errors 
        });
      }

      const leadsData = results.data as any[];
      let inserted = 0;
      let updated = 0;
      let skippedInvalid = 0;
      let skippedDuplicates = 0;
      const sampleLeads = [];

      for (const row of leadsData) {
        const { name, phone, notes, tags } = row;
        
        // Validate required fields
        if (!phone || !phone.trim()) {
          skippedInvalid++;
          continue;
        }

        let normalizedPhone;
        try {
          normalizedPhone = normalizePhone(phone.trim());
        } catch (error) {
          skippedInvalid++;
          continue;
        }

        // Check for duplicates
        const existingLeads = await storage.getLeads(req.userId);
        const isDuplicate = existingLeads.some(lead => lead.phone === normalizedPhone);
        
        if (isDuplicate) {
          skippedDuplicates++;
          // Could implement update logic here if needed
          continue;
        }

        // Create new lead
        const leadData = {
          userId: req.userId,
          name: name?.trim() || 'Unknown',
          phone: normalizedPhone,
          notes: notes?.trim() || null,
          tags: tags ? (Array.isArray(tags) ? tags : [tags.toString()]) : [],
          suppressed: false
        };

        const newLead = await storage.createLead(leadData);
        inserted++;
        
        if (sampleLeads.length < 5) {
          sampleLeads.push({
            name: newLead.name,
            phone: newLead.phone,
            notes: newLead.notes
          });
        }
      }

      res.json({
        inserted,
        updated,
        skipped_invalid: skippedInvalid,
        skipped_duplicates: skippedDuplicates,
        sample: sampleLeads
      });

    } catch (error) {
      console.error('CSV import error:', error);
      res.status(500).json({ message: "Failed to import CSV file" });
    }
  });

  // NEW: Batch import and call endpoint
  app.post("/api/leads/import-and-call", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const { leads: leadsData, campaignName, systemPrompt, maxConcurrency = 5 } = req.body;
      
      if (!Array.isArray(leadsData) || leadsData.length === 0) {
        return res.status(400).json({ message: "Invalid or empty leads data" });
      }

      if (!campaignName || campaignName.trim().length === 0) {
        return res.status(400).json({ message: "Campaign name is required for batch calling" });
      }

      // Normalize phone numbers to E.164 format
      const normalizePhone = (phone: string): string => {
        // Remove all non-digit characters except +
        const cleaned = phone.replace(/[^\d+]/g, '');
        
        // If it starts with +, keep it as is
        if (cleaned.startsWith('+')) {
          return cleaned;
        }
        
        // If it's 10 digits, assume US number
        if (cleaned.length === 10) {
          return `+1${cleaned}`;
        }
        
        // If it's 11 digits and starts with 1, assume US number
        if (cleaned.length === 11 && cleaned.startsWith('1')) {
          return `+${cleaned}`;
        }
        
        // Otherwise, add + if not present
        return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
      };

      // Step 1: Import leads
      const processedLeads = leadsData.map(lead => ({
        id: crypto.randomUUID(),
        user_id: req.userId,
        name: lead.name || 'Unknown',
        phone: normalizePhone(lead.phone || ''),
        notes: lead.notes || '',
        tags: Array.isArray(lead.tags) ? lead.tags : (lead.tags ? [lead.tags] : []),
        suppressed: false,
        created_at: new Date(),
        updated_at: new Date()
      }));

      const createdLeads = await storage.createLeads(processedLeads);

      // Step 2: Create campaign for batch calling
      const campaignData = {
        id: crypto.randomUUID(),
        user_id: req.userId,
        name: campaignName.trim(),
        agent_preset_id: null,
        system_prompt: systemPrompt || null,
        max_concurrency: Math.min(Math.max(maxConcurrency, 1), 20),
        window_start: '09:00',
        window_end: '18:00',
        status: 'draft' as const,
        created_at: new Date(),
        updated_at: new Date()
      };

      const campaign = await storage.createCampaign(campaignData);

      // Step 3: Create call jobs for all imported leads
      const callJobs = createdLeads.map(lead => ({
        id: crypto.randomUUID(),
        user_id: req.userId,
        campaign_id: campaign.id,
        lead_id: lead.id,
        status: 'pending' as const,
        priority: 1,
        scheduled_at: new Date(),
        created_at: new Date(),
        updated_at: new Date()
      }));

      await storage.createCallJobs(callJobs);

      // Step 4: Start the campaign
      await storage.updateCampaign(campaign.id, req.userId, { 
        status: 'running',
        updated_at: new Date()
      });

      // Trigger dispatcher to process jobs
      try {
        await dispatcher.processJobs();
      } catch (dispatchError) {
        console.error('Dispatcher trigger failed:', dispatchError);
      }

      res.json({ 
        imported: createdLeads.length, 
        campaign: campaign,
        jobsCreated: callJobs.length,
        message: `Successfully imported ${createdLeads.length} leads and started calling campaign "${campaign.name}"`
      });
    } catch (error) {
      console.error('Import and call error:', error);
      res.status(500).json({ message: "Failed to import leads and start calling" });
    }
  });

  // A2: Import & Call in one step (multipart)
  app.post("/api/campaigns/import-and-start", requireAuth, requireActiveSubscription, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No CSV file uploaded" });
      }

      const { name, agent_preset_id, system_prompt, max_concurrency = 5, window_start = "09:00", window_end = "18:00" } = req.body;
      
      if (!name || name.trim().length === 0) {
        return res.status(400).json({ message: "Campaign name is required" });
      }

      const csvText = req.file.buffer.toString('utf-8');
      
      // Parse CSV
      const results = Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
        transformHeader: (header) => header.toLowerCase().trim()
      });

      if (results.errors.length > 0) {
        return res.status(400).json({ 
          message: "CSV parsing error", 
          errors: results.errors 
        });
      }

      const leadsData = results.data as any[];
      let importedLeads = 0;
      let skippedInvalid = 0;
      const leadsToProcess = [];

      // Step 1: Import leads
      for (const row of leadsData) {
        const { name: leadName, phone, notes, tags } = row;
        
        if (!phone || !phone.trim()) {
          skippedInvalid++;
          continue;
        }

        let normalizedPhone;
        try {
          normalizedPhone = normalizePhone(phone.trim());
        } catch (error) {
          skippedInvalid++;
          continue;
        }

        // Check if phone is suppressed
        const isSuppressed = await storage.isPhoneSuppressed(req.userId, normalizedPhone);
        if (isSuppressed) {
          skippedInvalid++;
          continue;
        }

        // Create lead
        const leadData = {
          userId: req.userId,
          name: leadName?.trim() || 'Unknown',
          phone: normalizedPhone,
          notes: notes?.trim() || null,
          tags: tags ? (Array.isArray(tags) ? tags : [tags.toString()]) : [],
          suppressed: false
        };

        const newLead = await storage.createLead(leadData);
        leadsToProcess.push(newLead);
        importedLeads++;
      }

      if (leadsToProcess.length === 0) {
        return res.status(400).json({ message: "No valid leads found in CSV" });
      }

      // Step 2: Create campaign
      const campaignData = {
        userId: req.userId,
        name: name.trim(),
        agentPresetId: agent_preset_id || null,
        systemPrompt: system_prompt || null,
        maxConcurrency: Math.min(Math.max(parseInt(max_concurrency) || 5, 1), 20),
        windowStart: window_start || "09:00",
        windowEnd: window_end || "18:00",
        status: 'running'
      };

      const campaign = await storage.createCampaign(campaignData);

      // Step 3: Create call jobs for all leads
      const callJobs = leadsToProcess.map(lead => ({
        userId: req.userId, // CRITICAL: Include userId for dispatcher
        campaignId: campaign.id,
        leadId: lead.id,
        status: 'pending',
        attempts: 0,
        lastError: null,
        scheduledAt: null
      }));

      await storage.createCallJobs(callJobs);

      // Step 4: Trigger dispatcher to start processing
      await dispatcher.processJobs();

      const importSummary = {
        imported: importedLeads,
        skipped_invalid: skippedInvalid,
        total_processed: leadsData.length
      };

      res.json({
        campaignId: campaign.id,
        jobsCreated: callJobs.length,
        importSummary,
        message: `Campaign "${campaign.name}" created with ${callJobs.length} call jobs. Calling will begin shortly.`
      });

    } catch (error) {
      console.error('Import and start error:', error);
      res.status(500).json({ message: "Failed to import CSV and start campaign" });
    }
  });

  app.post("/api/leads/:id/suppress", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const { id } = req.params;

      // Get lead to get phone number
      const lead = await storage.getLeadById(id, req.userId);

      if (!lead) {
        return res.status(404).json({ message: "Lead not found" });
      }

      // Update lead as suppressed
      await storage.updateLead(id, req.userId, { suppressed: true });

      // Add to suppression list
      try {
        await storage.createSuppression({
          id: crypto.randomUUID(),
          user_id: req.userId,
          phone: lead.phone,
          created_at: new Date()
        });
      } catch (error) {
        console.error('Suppression list error:', error);
      }

      res.json({ message: "Lead suppressed successfully" });
    } catch (error) {
      console.error('Suppress lead error:', error);
      res.status(500).json({ message: "Failed to suppress lead" });
    }
  });

  // Instant call endpoint - call a single phone number immediately
  app.post("/api/calls/instant", async (req, res) => {
    try {
      const { phone, name, systemPrompt } = req.body;

      // Validation
      if (!phone || !phone.trim()) {
        return res.status(400).json({ message: "Phone number is required" });
      }

      // Normalize phone number to E.164 format
      let normalizedPhone;
      try {
        normalizedPhone = normalizePhone(phone.trim());
      } catch (error) {
        return res.status(400).json({ message: "Invalid phone number format" });
      }

      // Get ElevenLabs credentials
      const elevenLabsApiKey = process.env.ELEVENLABS_API_KEY;
      const agentId = process.env.ELEVENLABS_AGENT_ID;
      // Hardcoded correct phone number ID
      const phoneNumberId = 'phnum_4101k9j74npkf4k9pkemfb8drvz7';

      if (!elevenLabsApiKey || !agentId) {
        console.error('Missing ElevenLabs credentials:', {
          hasApiKey: !!elevenLabsApiKey,
          hasAgentId: !!agentId
        });
        return res.status(500).json({ message: "ElevenLabs not configured" });
      }

      console.log(`📞 Making direct ElevenLabs call to ${normalizedPhone}`);
      console.log('Using agent:', agentId);
      console.log('Using phone number ID:', phoneNumberId);

      // Make direct ElevenLabs API call
      const response = await fetch('https://api.elevenlabs.io/v1/convai/twilio/outbound-call', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': elevenLabsApiKey,
        },
        body: JSON.stringify({
          agent_id: agentId,
          agent_phone_number_id: phoneNumberId,
          to_number: normalizedPhone,
          conversation_initiation_client_data: {
            systemPrompt: systemPrompt || "You are a helpful AI assistant making an outbound call.",
            metadata: {
              contactName: name || 'Unknown',
              callType: 'instant'
            }
          }
        })
      });

      const responseText = await response.text();
      
      console.log('ElevenLabs API response:', {
        status: response.status,
        ok: response.ok,
        body: responseText.substring(0, 500)
      });

      if (!response.ok) {
        console.error('❌ ElevenLabs call failed:', responseText);
        return res.status(500).json({ 
          message: "Failed to initiate call",
          error: responseText 
        });
      }

      const result = JSON.parse(responseText);
      const conversationId = result.conversation_id || result.conversationId || result.id;

      console.log('✅ Call initiated successfully! Conversation ID:', conversationId);

      res.json({
        success: true,
        message: `Call initiated to ${normalizedPhone}`,
        conversationId: conversationId,
        phone: normalizedPhone
      });

    } catch (error) {
      console.error('Instant call error:', error);
      res.status(500).json({ message: "Failed to initiate call" });
    }
  });

  // Campaigns endpoints
  app.get("/api/campaigns", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const campaigns = await storage.getCampaigns(req.userId);
      res.json(campaigns || []);
    } catch (error) {
      console.error('Get campaigns error:', error);
      res.status(500).json({ message: "Failed to fetch campaigns" });
    }
  });

  app.post("/api/campaigns", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const { name, agent_preset_id, system_prompt, max_concurrency = 5, window_start = '09:00', window_end = '18:00' } = req.body;

      // Validation
      if (!name || name.trim().length === 0) {
        return res.status(400).json({ message: "Campaign name is required" });
      }

      if (max_concurrency < 1 || max_concurrency > 20) {
        return res.status(400).json({ message: "Max concurrency must be between 1 and 20" });
      }

      if (window_start >= window_end) {
        return res.status(400).json({ message: "Window start must be before window end" });
      }

      if (system_prompt && system_prompt.length > 8000) {
        return res.status(400).json({ message: "System prompt must be 8000 characters or less" });
      }

      const campaignData = {
        id: crypto.randomUUID(),
        user_id: req.userId,
        name: name.trim(),
        agent_preset_id: agent_preset_id || null,
        system_prompt: system_prompt || null,
        max_concurrency,
        window_start,
        window_end,
        status: 'draft' as const,
        created_at: new Date(),
        updated_at: new Date()
      };

      const campaign = await storage.createCampaign(campaignData);
      res.json(campaign);
    } catch (error) {
      console.error('Create campaign error:', error);
      res.status(500).json({ message: "Failed to create campaign" });
    }
  });

  app.post("/api/campaigns/:id/start", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const { id } = req.params;

      // Verify campaign ownership
      const campaign = await storage.getCampaignById(id, req.userId);
      
      if (!campaign) {
        return res.status(404).json({ message: "Campaign not found" });
      }

      // Check if there are leads to work with
      const leads = await storage.getLeads(req.userId, 1);

      if (!leads.length) {
        return res.status(400).json({ message: "No leads available for this campaign" });
      }

      // Update campaign status to running
      await storage.updateCampaign(id, req.userId, { 
        status: 'running',
        updated_at: new Date()
      });

      // Create jobs for all non-suppressed leads if none exist
      const activeLeads = await storage.getLeads(req.userId);
      const validLeads = activeLeads.filter(lead => !lead.suppressed);

      if (validLeads.length > 0) {
        const callJobs = validLeads.map(lead => ({
          id: crypto.randomUUID(),
          user_id: req.userId,
          campaign_id: id,
          lead_id: lead.id,
          status: 'pending' as const,
          priority: 1,
          scheduled_at: new Date(),
          created_at: new Date(),
          updated_at: new Date()
        }));

        await storage.createCallJobs(callJobs);
      }

      // Trigger dispatcher
      try {
        await dispatcher.processJobs();
      } catch (dispatchError) {
        console.error('Dispatcher trigger failed:', dispatchError);
      }

      res.json({ message: "Campaign started successfully" });
    } catch (error) {
      console.error('Start campaign error:', error);
      res.status(500).json({ message: "Failed to start campaign" });
    }
  });

  app.post("/api/campaigns/:id/pause", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const { id } = req.params;

      // Verify campaign ownership
      const campaign = await storage.getCampaignById(id, req.userId);
      
      if (!campaign) {
        return res.status(404).json({ message: "Campaign not found" });
      }

      // Update campaign status to paused
      await storage.updateCampaign(id, req.userId, { 
        status: 'paused',
        updated_at: new Date()
      });

      res.json({ message: "Campaign paused successfully" });
    } catch (error) {
      console.error('Pause campaign error:', error);
      res.status(500).json({ message: "Failed to pause campaign" });
    }
  });

  // Call history with live logs
  app.get("/api/calls/history", requireAuth, async (req, res) => {
    try {
      const calls = await storage.getCallsWithDetails(req.userId);
      res.json(calls);
    } catch (error) {
      console.error('Get call history error:', error);
      res.status(500).json({ message: "Failed to get call history" });
    }
  });

  // Get conversation details from ElevenLabs
  app.get("/api/calls/conversation/:conversationId", async (req, res) => {
    try {
      const { conversationId } = req.params;

      if (!process.env.ELEVENLABS_API_KEY) {
        return res.status(500).json({ message: "ElevenLabs API key not configured" });
      }

      // Fetch conversation details from ElevenLabs
      const response = await fetch(`https://api.elevenlabs.io/v1/convai/conversations/${conversationId}`, {
        headers: {
          'xi-api-key': process.env.ELEVENLABS_API_KEY,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`ElevenLabs conversation fetch failed: HTTP ${response.status} - ${errorText}`);
        return res.status(response.status).json({ 
          message: "Failed to fetch conversation details",
          error: errorText 
        });
      }

      const rawData = await response.json();
      
      // Normalize the response to include metadata in a consistent format
      const conversationData = {
        ...rawData,
        metadata: {
          start_time_unix_secs: rawData.start_time_unix_secs,
          call_duration_secs: rawData.call_duration_secs,
        },
        // Filter transcript to only include entries with actual messages
        transcript: rawData.transcript?.filter((t: any) => t.message) || []
      };
      
      res.json(conversationData);
    } catch (error) {
      console.error('Get conversation details error:', error);
      res.status(500).json({ message: "Failed to get conversation details" });
    }
  });

  // Cutoff timestamp for showing only NEW conversations (set to server startup time)
  const conversationCutoffTimestamp = Math.floor(Date.now() / 1000);
  console.log(`Conversation history cutoff set to: ${new Date(conversationCutoffTimestamp * 1000).toISOString()}`);

  // List conversations from ElevenLabs
  app.get("/api/calls/conversations", async (req, res) => {
    try {
      if (!process.env.ELEVENLABS_API_KEY) {
        return res.status(500).json({ message: "ElevenLabs API key not configured" });
      }

      // Hardcoded agent ID for phone number +19789499707
      const agentId = "agent_5501kcrkrckzes7t20q0xzgwpanx";
      const pageSize = parseInt(req.query.page_size as string) || 50;

      // Build URL with agent_id filter
      const url = `https://api.elevenlabs.io/v1/convai/conversations?page_size=${pageSize}&agent_id=${agentId}`;

      // Fetch conversation list from ElevenLabs
      const response = await fetch(url, {
        headers: {
          'xi-api-key': process.env.ELEVENLABS_API_KEY,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`ElevenLabs conversations list failed: HTTP ${response.status} - ${errorText}`);
        
        return res.status(response.status).json({ 
          message: "Failed to fetch conversations",
          error: errorText 
        });
      }

      const conversationsData = await response.json();
      
      // Filter conversations to only include those from server startup onwards
      const filteredConversations = conversationsData.conversations?.filter((conv: any) => {
        const startTime = conv.start_time_unix_secs || conv.metadata?.start_time_unix_secs || 0;
        return startTime >= conversationCutoffTimestamp;
      }) || [];
      
      res.json({ 
        ...conversationsData, 
        conversations: filteredConversations 
      });
    } catch (error) {
      console.error('Get conversations list error:', error);
      res.status(500).json({ message: "Failed to get conversations list" });
    }
  });

  // Actions endpoints
  app.post("/api/actions/send-sms", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const { leadId, phone, body } = req.body;
      
      // Mock SMS sending - in production this would use Twilio
      console.log(`Sending SMS to ${phone || 'lead'}: ${body}`);
      
      res.json({ message: "SMS sent successfully" });
    } catch (error) {
      console.error('Send SMS error:', error);
      res.status(500).json({ message: "Failed to send SMS" });
    }
  });

  app.post("/api/actions/mark-disposition", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const { jobId, disposition, notes } = req.body;
      
      // Update job disposition
      await storage.updateCallJob(jobId, req.userId, { 
        disposition,
        notes: notes || null,
        updated_at: new Date()
      });
      
      res.json({ message: "Disposition marked successfully" });
    } catch (error) {
      console.error('Mark disposition error:', error);
      res.status(500).json({ message: "Failed to mark disposition" });
    }
  });

  app.post("/api/actions/schedule-callback", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const { leadId, jobId, isoDatetime } = req.body;
      
      // Mock callback scheduling - would integrate with calendar in production
      console.log(`Scheduling callback for ${leadId || jobId} at ${isoDatetime}`);
      
      res.json({ message: "Callback scheduled successfully" });
    } catch (error) {
      console.error('Schedule callback error:', error);
      res.status(500).json({ message: "Failed to schedule callback" });
    }
  });

  const httpServer = createServer(app);
  
  return httpServer;
}