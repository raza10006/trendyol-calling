import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { requireAuth, requireActiveSubscription } from "./auth";
import { supabaseAdmin } from "./supabase";
import { insertLeadSchema, insertCampaignSchema, insertCallJobSchema } from "@shared/schema";
import { z } from "zod";
import crypto from "crypto";
import twilio from "twilio";

export async function registerRoutes(app: Express): Promise<Server> {
  // Health check
  app.get("/api/healthz", (req, res) => {
    res.status(200).json({ status: "ok" });
  });

  // User endpoints
  app.get("/api/users/me", requireAuth, async (req, res) => {
    try {
      const { data: user, error } = await supabaseAdmin
        .from('users_app')
        .select('*')
        .eq('id', req.userId)
        .single();

      if (error || !user) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json(user);
    } catch (error) {
      console.error('Get user error:', error);
      res.status(500).json({ message: "Failed to fetch user profile" });
    }
  });

  app.post("/api/users/booking-link", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const { booking_link } = req.body;

      const { data, error } = await supabaseAdmin
        .from('users_app')
        .update({ booking_link })
        .eq('id', req.userId)
        .select()
        .single();

      if (error) {
        return res.status(400).json({ message: "Failed to update booking link" });
      }

      res.json(data);
    } catch (error) {
      console.error('Update booking link error:', error);
      res.status(500).json({ message: "Failed to update booking link" });
    }
  });

  app.patch("/api/user/profile", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const updates = req.body;
      const updatedUser = await storage.updateUser(req.userId, updates);
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(updatedUser);
    } catch (error) {
      res.status(500).json({ message: "Failed to update user profile" });
    }
  });

  // Billing endpoints
  // TODO(payments): Replace with real Payoneer integration
  app.post("/api/billing/activate-dummy", requireAuth, async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('users_app')
        .update({ 
          is_active_subscriber: true,
          plan: 'pro'
        })
        .eq('id', req.userId)
        .select()
        .single();

      if (error) {
        return res.status(400).json({ message: "Failed to activate subscription" });
      }

      res.json({ 
        status: 'active', 
        plan: 'pro',
        message: 'Subscription activated (demo mode)'
      });
    } catch (error) {
      console.error('Activate dummy subscription error:', error);
      res.status(500).json({ message: "Failed to activate subscription" });
    }
  });

  app.post("/api/billing/cancel-dummy", requireAuth, async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('users_app')
        .update({ 
          is_active_subscriber: false,
          plan: 'free'
        })
        .eq('id', req.userId)
        .select()
        .single();

      if (error) {
        return res.status(400).json({ message: "Failed to cancel subscription" });
      }

      res.json({ 
        status: 'canceled', 
        plan: 'free',
        message: 'Subscription canceled (demo mode)'
      });
    } catch (error) {
      console.error('Cancel dummy subscription error:', error);
      res.status(500).json({ message: "Failed to cancel subscription" });
    }
  });

  // TODO(payments): Replace with real Payoneer checkout integration
  app.post("/api/billing/create-checkout-session", requireAuth, async (req, res) => {
    try {
      // For now, just redirect to activate dummy
      res.json({ redirectUrl: "/app/settings?activate=true" });
    } catch (error) {
      res.status(500).json({ message: "Failed to create checkout session" });
    }
  });

  app.post("/api/webhooks/payoneer", async (req, res) => {
    try {
      const signature = req.headers['x-payoneer-signature'];
      const webhookSecret = process.env.PAYONEER_WEBHOOK_SECRET;
      
      // Verify webhook signature
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret || '')
        .update(JSON.stringify(req.body))
        .digest('hex');
      
      if (signature !== expectedSignature) {
        return res.status(401).json({ message: "Invalid signature" });
      }

      const { event, userId } = req.body;
      
      if (event === 'subscription_activated') {
        await storage.updateUser(userId, {
          isActiveSubscriber: true,
          plan: 'pro'
        });
      } else if (event === 'subscription_cancelled' || event === 'subscription_expired') {
        await storage.updateUser(userId, {
          isActiveSubscriber: false
        });
      }

      res.status(200).json({ received: true });
    } catch (error) {
      res.status(500).json({ message: "Webhook processing failed" });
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
        twilioPhone: phoneNumber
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

      let query = supabaseAdmin
        .from('leads')
        .select('*')
        .eq('user_id', req.userId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (search) {
        query = query.or(`name.ilike.%${search}%,phone.ilike.%${search}%`);
      }

      const { data: leads, error } = await query;

      if (error) {
        throw error;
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
        user_id: req.userId,
        name: lead.name || 'Unknown',
        phone: normalizePhone(lead.phone || ''),
        notes: lead.notes || '',
        tags: Array.isArray(lead.tags) ? lead.tags : (lead.tags ? [lead.tags] : []),
        suppressed: false
      }));

      const { data: createdLeads, error } = await supabaseAdmin
        .from('leads')
        .insert(processedLeads)
        .select();

      if (error) {
        throw error;
      }

      res.json({ imported: createdLeads?.length || 0, leads: createdLeads });
    } catch (error) {
      console.error('Import leads error:', error);
      res.status(500).json({ message: "Failed to import leads" });
    }
  });

  app.post("/api/leads/:id/suppress", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const { id } = req.params;

      // Get lead to get phone number
      const { data: lead, error: leadError } = await supabaseAdmin
        .from('leads')
        .select('phone')
        .eq('id', id)
        .eq('user_id', req.userId)
        .single();

      if (leadError || !lead) {
        return res.status(404).json({ message: "Lead not found" });
      }

      // Update lead as suppressed
      const { error: updateError } = await supabaseAdmin
        .from('leads')
        .update({ suppressed: true })
        .eq('id', id)
        .eq('user_id', req.userId);

      if (updateError) {
        throw updateError;
      }

      // Add to suppression list
      const { error: suppressError } = await supabaseAdmin
        .from('suppression')
        .upsert({ 
          user_id: req.userId, 
          phone: lead.phone 
        });

      if (suppressError) {
        console.error('Suppression list error:', suppressError);
      }

      res.json({ message: "Lead suppressed successfully" });
    } catch (error) {
      console.error('Suppress lead error:', error);
      res.status(500).json({ message: "Failed to suppress lead" });
    }
  });

  // Campaigns endpoints
  app.get("/api/campaigns", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const { data: campaigns, error } = await supabaseAdmin
        .from('campaigns')
        .select('*')
        .eq('user_id', req.userId)
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }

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
        user_id: req.userId,
        name: name.trim(),
        agent_preset_id: agent_preset_id || null,
        system_prompt: system_prompt || null,
        max_concurrency,
        window_start,
        window_end,
        status: 'draft'
      };

      const { data: campaign, error } = await supabaseAdmin
        .from('campaigns')
        .insert(campaignData)
        .select()
        .single();

      if (error) {
        throw error;
      }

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
      const { data: campaign, error: campaignError } = await supabaseAdmin
        .from('campaigns')
        .select('*')
        .eq('id', id)
        .eq('user_id', req.userId)
        .single();

      if (campaignError || !campaign) {
        return res.status(404).json({ message: "Campaign not found" });
      }

      // Check if there are jobs or leads to work with
      const { data: existingJobs } = await supabaseAdmin
        .from('call_jobs')
        .select('id')
        .eq('campaign_id', id)
        .eq('status', 'pending')
        .limit(1);

      const { data: leads } = await supabaseAdmin
        .from('leads')
        .select('id')
        .eq('user_id', req.userId)
        .eq('suppressed', false)
        .limit(1);

      if (!existingJobs?.length && !leads?.length) {
        return res.status(400).json({ message: "No leads available for this campaign" });
      }

      // Lazy job creation - create jobs for all non-suppressed leads if none exist
      if (!existingJobs?.length && leads?.length) {
        const { data: allLeads } = await supabaseAdmin
          .from('leads')
          .select('id')
          .eq('user_id', req.userId)
          .eq('suppressed', false);

        if (allLeads?.length) {
          const jobs = allLeads.map(lead => ({
            campaign_id: id,
            lead_id: lead.id,
            status: 'pending'
          }));

          const { error: jobsError } = await supabaseAdmin
            .from('call_jobs')
            .insert(jobs);

          if (jobsError) {
            console.error('Error creating jobs:', jobsError);
            return res.status(500).json({ message: "Failed to create campaign jobs" });
          }
        }
      }

      // Update campaign status to running
      const { data: updatedCampaign, error: updateError } = await supabaseAdmin
        .from('campaigns')
        .update({ status: 'running' })
        .eq('id', id)
        .eq('user_id', req.userId)
        .select()
        .single();

      if (updateError) {
        throw updateError;
      }

      res.json(updatedCampaign);
    } catch (error) {
      console.error('Start campaign error:', error);
      res.status(500).json({ message: "Failed to start campaign" });
    }
  });

  app.post("/api/campaigns/:id/pause", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const { id } = req.params;

      const { data: campaign, error } = await supabaseAdmin
        .from('campaigns')
        .update({ status: 'paused' })
        .eq('id', id)
        .eq('user_id', req.userId)
        .select()
        .single();

      if (error || !campaign) {
        return res.status(404).json({ message: "Campaign not found" });
      }

      res.json(campaign);
    } catch (error) {
      console.error('Pause campaign error:', error);
      res.status(500).json({ message: "Failed to pause campaign" });
    }
  });

  app.get("/api/campaigns/:id/stats", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const { id } = req.params;

      // Verify campaign ownership
      const { data: campaign, error: campaignError } = await supabaseAdmin
        .from('campaigns')
        .select('*')
        .eq('id', id)
        .eq('user_id', req.userId)
        .single();

      if (campaignError || !campaign) {
        return res.status(404).json({ message: "Campaign not found" });
      }

      // Get job counts
      const { data: jobs } = await supabaseAdmin
        .from('call_jobs')
        .select('status')
        .eq('campaign_id', id);

      // Get call outcomes and dispositions
      const { data: calls } = await supabaseAdmin
        .from('calls')
        .select('outcome, disposition, started_at, ended_at')
        .in('job_id', jobs?.map(j => j.id) || []);

      const jobCounts = {
        totalJobs: jobs?.length || 0,
        queued: jobs?.filter(j => j.status === 'pending').length || 0,
        dialing: jobs?.filter(j => j.status === 'dialing').length || 0,
        live: jobs?.filter(j => j.status === 'live').length || 0,
        completed: jobs?.filter(j => j.status === 'completed').length || 0,
        failed: jobs?.filter(j => j.status === 'failed').length || 0
      };

      const dispositions = {
        interested: calls?.filter(c => c.disposition === 'interested').length || 0,
        callback: calls?.filter(c => c.disposition === 'callback').length || 0,
        not_interested: calls?.filter(c => c.disposition === 'not_interested').length || 0,
        voicemail: calls?.filter(c => c.disposition === 'voicemail').length || 0,
        bad_number: calls?.filter(c => c.disposition === 'bad_number').length || 0
      };

      const answers = calls?.filter(c => c.outcome === 'answered').length || 0;
      const voicemails = calls?.filter(c => c.outcome === 'voicemail').length || 0;

      // Calculate average call duration
      const completedCalls = calls?.filter(c => c.started_at && c.ended_at) || [];
      const totalSeconds = completedCalls.reduce((sum, call) => {
        const start = new Date(call.started_at!);
        const end = new Date(call.ended_at!);
        return sum + (end.getTime() - start.getTime()) / 1000;
      }, 0);
      const avgCallSeconds = completedCalls.length > 0 ? Math.round(totalSeconds / completedCalls.length) : 0;

      res.json({
        ...jobCounts,
        dispositions,
        answers,
        voicemails,
        avgCallSeconds
      });
    } catch (error) {
      console.error('Get campaign stats error:', error);
      res.status(500).json({ message: "Failed to fetch campaign stats" });
    }
  });

  // Actions endpoints (used by ElevenLabs agent tools)
  app.post("/api/actions/send-sms", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const { leadId, phone, body } = req.body;

      if (!body || body.trim().length === 0) {
        return res.status(400).json({ message: "SMS body is required" });
      }

      let recipientPhone = phone;

      // Resolve phone from leadId if needed
      if (leadId && !phone) {
        const { data: lead, error } = await supabaseAdmin
          .from('leads')
          .select('phone')
          .eq('id', leadId)
          .eq('user_id', req.userId)
          .single();

        if (error || !lead) {
          return res.status(404).json({ message: "Lead not found" });
        }
        recipientPhone = lead.phone;
      }

      if (!recipientPhone) {
        return res.status(400).json({ message: "Phone number is required" });
      }

      // Get user's Twilio phone number
      const { data: user } = await supabaseAdmin
        .from('users_app')
        .select('twilio_phone')
        .eq('id', req.userId)
        .single();

      if (!user?.twilio_phone) {
        return res.status(400).json({ message: "No Twilio phone number allocated. Please allocate one in Settings." });
      }

      // Initialize Twilio client
      const twilioClient = twilio(
        process.env.TWILIO_ACCOUNT_SID!,
        process.env.TWILIO_AUTH_TOKEN!
      );

      // Send SMS
      const message = await twilioClient.messages.create({
        body: body.trim(),
        to: recipientPhone,
        from: user.twilio_phone,
        ...(process.env.TWILIO_MESSAGING_SERVICE_SID && {
          messagingServiceSid: process.env.TWILIO_MESSAGING_SERVICE_SID
        })
      });

      // TODO: Log activity to activity_log table
      console.log(`SMS sent to ${recipientPhone} from ${user.twilio_phone}: ${body.trim()}`);

      res.json({ 
        sent: true, 
        messageSid: message.sid,
        to: recipientPhone,
        from: user.twilio_phone 
      });
    } catch (error: any) {
      console.error('Send SMS error:', error);
      res.status(500).json({ 
        message: "Failed to send SMS", 
        error: error.message || "Unknown error" 
      });
    }
  });

  app.post("/api/actions/mark-disposition", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const { jobId, disposition, notes } = req.body;

      if (!jobId || !disposition) {
        return res.status(400).json({ message: "Job ID and disposition are required" });
      }

      // Valid dispositions
      const validDispositions = ['interested', 'callback', 'not_interested', 'voicemail', 'bad_number'];
      if (!validDispositions.includes(disposition)) {
        return res.status(400).json({ message: "Invalid disposition value" });
      }

      // Get the call record associated with this job
      const { data: call, error: callError } = await supabaseAdmin
        .from('calls')
        .select('id')
        .eq('job_id', jobId)
        .single();

      if (callError || !call) {
        return res.status(404).json({ message: "Call record not found for this job" });
      }

      // Update call disposition
      const { error: updateCallError } = await supabaseAdmin
        .from('calls')
        .update({ 
          disposition, 
          notes: notes || null 
        })
        .eq('id', call.id);

      if (updateCallError) {
        throw updateCallError;
      }

      // Update job status to completed
      const { data: updatedJob, error: jobError } = await supabaseAdmin
        .from('call_jobs')
        .update({ status: 'completed' })
        .eq('id', jobId)
        .select()
        .single();

      if (jobError) {
        throw jobError;
      }

      res.json({
        success: true,
        job: updatedJob,
        disposition,
        notes: notes || null
      });
    } catch (error) {
      console.error('Mark disposition error:', error);
      res.status(500).json({ message: "Failed to mark disposition" });
    }
  });

  app.post("/api/actions/schedule-callback", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const { leadId, jobId, isoDatetime } = req.body;

      if (!isoDatetime) {
        return res.status(400).json({ message: "ISO datetime is required" });
      }

      const scheduledAt = new Date(isoDatetime);
      if (isNaN(scheduledAt.getTime())) {
        return res.status(400).json({ message: "Invalid datetime format" });
      }

      if (scheduledAt <= new Date()) {
        return res.status(400).json({ message: "Callback must be scheduled for future time" });
      }

      let targetLeadId = leadId;
      let targetCampaignId = null;

      // If jobId provided, get lead and campaign from existing job
      if (jobId && !leadId) {
        const { data: job, error } = await supabaseAdmin
          .from('call_jobs')
          .select('lead_id, campaign_id')
          .eq('id', jobId)
          .single();

        if (error || !job) {
          return res.status(404).json({ message: "Job not found" });
        }
        
        targetLeadId = job.lead_id;
        targetCampaignId = job.campaign_id;
      }

      if (!targetLeadId) {
        return res.status(400).json({ message: "Lead ID is required (directly or via job ID)" });
      }

      // Verify lead ownership
      const { data: lead, error: leadError } = await supabaseAdmin
        .from('leads')
        .select('id')
        .eq('id', targetLeadId)
        .eq('user_id', req.userId)
        .single();

      if (leadError || !lead) {
        return res.status(404).json({ message: "Lead not found" });
      }

      // Create new scheduled call job
      const newJob = {
        lead_id: targetLeadId,
        campaign_id: targetCampaignId,
        status: 'scheduled' as const,
        scheduled_at: scheduledAt.toISOString(),
        attempts: 0
      };

      const { data: createdJob, error: createError } = await supabaseAdmin
        .from('call_jobs')
        .insert(newJob)
        .select()
        .single();

      if (createError) {
        throw createError;
      }

      res.json({
        success: true,
        job: createdJob,
        scheduledFor: scheduledAt.toISOString()
      });
    } catch (error) {
      console.error('Schedule callback error:', error);
      res.status(500).json({ message: "Failed to schedule callback" });
    }
  });

  // Webhook endpoints
  app.post("/api/webhooks/twilio-status", async (req, res) => {
    try {
      // TODO: Verify X-Twilio-Signature header for security
      const { CallSid, CallStatus, CallDuration, RecordingUrl } = req.body;
      
      if (!CallSid) {
        return res.status(400).json({ message: "CallSid is required" });
      }

      // Find call record by Twilio Call SID
      const { data: call, error: findError } = await supabaseAdmin
        .from('calls')
        .select('id, job_id')
        .eq('twilio_call_sid', CallSid)
        .single();

      if (findError || !call) {
        console.warn(`Call not found for Twilio SID: ${CallSid}`);
        return res.status(200).json({ received: true }); // Still acknowledge webhook
      }

      // Map Twilio status to our outcome
      let outcome = null;
      let endedAt = null;

      switch (CallStatus) {
        case 'completed':
          outcome = 'completed';
          endedAt = new Date().toISOString();
          break;
        case 'busy':
          outcome = 'busy';
          endedAt = new Date().toISOString();
          break;
        case 'no-answer':
          outcome = 'no_answer';
          endedAt = new Date().toISOString();
          break;
        case 'failed':
          outcome = 'failed';
          endedAt = new Date().toISOString();
          break;
        case 'canceled':
          outcome = 'failed';
          endedAt = new Date().toISOString();
          break;
        // Don't update for intermediate statuses like 'initiated', 'ringing', 'in-progress'
      }

      // Update call record if we have a final status
      if (outcome) {
        const updateData: any = { outcome };
        
        if (endedAt) {
          updateData.ended_at = endedAt;
        }
        
        if (CallDuration) {
          updateData.duration_seconds = parseInt(CallDuration);
        }
        
        if (RecordingUrl) {
          updateData.recording_url = RecordingUrl;
        }

        const { error: updateError } = await supabaseAdmin
          .from('calls')
          .update(updateData)
          .eq('id', call.id);

        if (updateError) {
          console.error('Error updating call:', updateError);
        }

        // If call failed/completed and no disposition set, update job to failed/completed
        if (['failed', 'busy', 'no_answer'].includes(outcome)) {
          const { error: jobError } = await supabaseAdmin
            .from('call_jobs')
            .update({ status: 'failed' })
            .eq('id', call.job_id);

          if (jobError) {
            console.error('Error updating job status:', jobError);
          }
        }
      }

      console.log(`Twilio status update processed: ${CallSid} - ${CallStatus} -> ${outcome}`);
      res.status(200).json({ received: true });
    } catch (error) {
      console.error('Twilio webhook error:', error);
      res.status(500).json({ message: "Failed to process Twilio webhook" });
    }
  });

  app.post("/api/webhooks/agent-events", async (req, res) => {
    try {
      const { eventType, conversationId, metadata } = req.body;
      
      // Always include and trust our own metadata: { userId, campaignId, leadId, jobId }
      if (!metadata || !metadata.userId || !metadata.jobId) {
        console.warn('Agent event missing required metadata:', { eventType, metadata });
        return res.status(400).json({ message: "Missing required metadata" });
      }

      console.log(`Agent event: ${eventType} for job ${metadata.jobId}`, {
        conversationId: conversationId || 'unknown',
        userId: metadata.userId
      });

      switch (eventType) {
        case 'session.started':
          // Update job status to live
          await supabaseAdmin
            .from('call_jobs')
            .update({ status: 'live' })
            .eq('id', metadata.jobId);
          
          // Update call started_at if not already set
          await supabaseAdmin
            .from('calls')
            .update({ started_at: new Date().toISOString() })
            .eq('job_id', metadata.jobId)
            .is('started_at', null);
          break;

        case 'transcript.partial':
          // Could store partial transcripts for real-time monitoring
          // For now, we'll just log
          console.log(`Partial transcript for job ${metadata.jobId}:`, req.body.transcript?.text || '');
          break;

        case 'transcript.final':
          // Store final transcript
          if (req.body.transcript?.text) {
            await supabaseAdmin
              .from('calls')
              .update({ transcript_text: req.body.transcript.text })
              .eq('job_id', metadata.jobId);
          }
          break;

        case 'tool.invocation':
          // Route to our Actions endpoints
          const { toolName, parameters } = req.body;
          
          try {
            switch (toolName) {
              case 'send_sms':
                // Call our SMS action endpoint internally
                console.log(`Tool invocation: send_sms to lead ${metadata.leadId}`);
                // In a real implementation, you might make an internal API call or directly execute the logic
                break;

              case 'mark_disposition':
                if (parameters?.disposition) {
                  // Update call disposition directly
                  const { data: call } = await supabaseAdmin
                    .from('calls')
                    .select('id')
                    .eq('job_id', metadata.jobId)
                    .single();

                  if (call) {
                    await supabaseAdmin
                      .from('calls')
                      .update({ 
                        disposition: parameters.disposition,
                        notes: parameters.notes || null 
                      })
                      .eq('id', call.id);

                    // Mark job as completed if disposition is set
                    await supabaseAdmin
                      .from('call_jobs')
                      .update({ status: 'completed' })
                      .eq('id', metadata.jobId);
                  }
                }
                break;

              case 'schedule_callback':
                if (parameters?.isoDatetime && metadata.leadId) {
                  const scheduledAt = new Date(parameters.isoDatetime);
                  
                  // Create new scheduled job
                  await supabaseAdmin
                    .from('call_jobs')
                    .insert({
                      lead_id: metadata.leadId,
                      campaign_id: metadata.campaignId,
                      status: 'scheduled',
                      scheduled_at: scheduledAt.toISOString(),
                      attempts: 0
                    });
                }
                break;
            }
          } catch (toolError) {
            console.error(`Error processing tool invocation ${toolName}:`, toolError);
          }
          break;

        case 'session.ended':
          // Handle session end
          if (!metadata.jobId) break;

          // Check if disposition was already set
          const { data: call } = await supabaseAdmin
            .from('calls')
            .select('disposition, outcome')
            .eq('job_id', metadata.jobId)
            .single();

          // If no disposition set and outcome isn't voicemail/failed, default to not_interested
          if (call && !call.disposition && !['voicemail', 'failed', 'busy', 'no_answer'].includes(call.outcome || '')) {
            await supabaseAdmin
              .from('calls')
              .update({ disposition: 'not_interested' })
              .eq('job_id', metadata.jobId);
          }

          // Update job to completed if not already
          await supabaseAdmin
            .from('call_jobs')
            .update({ status: 'completed' })
            .eq('id', metadata.jobId);

          // Set ended_at if not already set
          await supabaseAdmin
            .from('calls')
            .update({ ended_at: new Date().toISOString() })
            .eq('job_id', metadata.jobId)
            .is('ended_at', null);
          break;

        default:
          console.log(`Unhandled agent event type: ${eventType}`);
      }

      // TODO: Log webhook deliveries to webhook_logs table
      res.status(200).json({ processed: true, eventType });
    } catch (error) {
      console.error('Agent webhook error:', error);
      res.status(500).json({ message: "Failed to process agent webhook" });
    }
  });

  // Job orchestration (internal endpoint)
  app.post("/api/jobs/tick", async (req, res) => {
    try {
      const adminSecret = req.headers['x-admin-secret'];
      if (adminSecret !== (process.env.ADMIN_SECRET || "dev-secret")) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const maxConcurrency = parseInt(process.env.MAX_CONCURRENCY || "20");
      
      // Get pending jobs and process them
      const pendingJobs = await storage.getPendingCallJobs(maxConcurrency);
      
      for (const job of pendingJobs) {
        // Check if lead is suppressed
        const campaign = await storage.getCampaignById(job.campaignId!, ""); // Skip user check for system operations
        if (!campaign) continue;

        const lead = await storage.getLeadById(job.leadId!, campaign.userId!);
        if (!lead || lead.suppressed) continue;

        const isPhoneSuppressed = await storage.isPhoneSuppressed(campaign.userId!, lead.phone);
        if (isPhoneSuppressed) continue;

        // Start call via ElevenLabs
        try {
          await storage.updateCallJob(job.id, { status: "dialing" });
          
          // Get user's Twilio phone number
          const user = await storage.getUser(campaign.userId!);
          if (!user?.twilioPhone) {
            throw new Error("No Twilio phone number allocated for user");
          }

          // Start ElevenLabs call
          const elevenLabsResponse = await fetch('https://api.elevenlabs.io/v1/convai/conversations', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'xi-api-key': process.env.ELEVENLABS_API_KEY!
            },
            body: JSON.stringify({
              agent_id: process.env.ELEVENLABS_AGENT_ID!,
              phone_number: lead.phone,
              caller_id: user.twilioPhone,
              metadata: {
                userId: campaign.userId,
                campaignId: job.campaignId,
                leadId: job.leadId,
                jobId: job.id,
                leadName: lead.name,
                bookingLink: user.bookingLink
              }
            })
          });

          if (!elevenLabsResponse.ok) {
            throw new Error(`ElevenLabs API error: ${elevenLabsResponse.statusText}`);
          }

          const callData = await elevenLabsResponse.json();
          console.log(`Started ElevenLabs call for job ${job.id} to ${lead.phone}, conversation ID: ${callData.conversation_id}`);
          
          // Create call record with conversation ID
          await storage.createCall({
            jobId: job.id,
            twilioCallSid: callData.conversation_id, // Store ElevenLabs conversation ID
            startedAt: new Date()
          });
          
        } catch (error) {
          await storage.updateCallJob(job.id, {
            status: "failed",
            lastError: error instanceof Error ? error.message : "Unknown error",
            attempts: (job.attempts || 0) + 1
          });
        }
      }

      res.json({ processed: pendingJobs.length });
    } catch (error) {
      res.status(500).json({ message: "Failed to process jobs" });
    }
  });

  // User stats endpoint
  app.get("/api/user/stats", requireAuth, requireActiveSubscription, async (req, res) => {
    try {
      const stats = await storage.getUserStats(req.userId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user stats" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
