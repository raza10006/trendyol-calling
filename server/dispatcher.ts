import { storage } from './storage';
import type { CallJob, InsertCall } from '@shared/schema';
import twilio from 'twilio';

// Phone format validation
function normalizePhone(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+')) return cleaned;
  if (cleaned.length === 10) return `+1${cleaned}`;
  if (cleaned.length === 11 && cleaned.startsWith('1')) return `+${cleaned}`;
  return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
}

// Dispatcher singleton for call orchestration
class CallDispatcher {
  private isRunning = false;
  private intervalId: NodeJS.Timeout | null = null;
  private mutex = false;

  constructor() {
    this.start();
  }

  start() {
    if (this.isRunning) return;
    
    this.isRunning = true;
    console.log('Call dispatcher started');
    
    // Run every 3 seconds
    this.intervalId = setInterval(() => {
      this.tick().catch(error => {
        console.error('Dispatcher tick error:', error);
      });
    }, 3000);
  }

  // Process jobs manually (for batch operations)
  async processJobs(): Promise<void> {
    await this.tick();
  }

  stop() {
    if (!this.isRunning) return;
    
    this.isRunning = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    console.log('Call dispatcher stopped');
  }

  private async tick() {
    // Prevent overlapping ticks
    if (this.mutex) return;
    this.mutex = true;

    try {
      const maxConcurrency = parseInt(process.env.MAX_CONCURRENCY || '20');
      
      // For simplicity in demo, allow concurrent calls
      const currentActiveCalls = 0;

      if (currentActiveCalls >= maxConcurrency) {
        console.log(`Max concurrency reached: ${currentActiveCalls}/${maxConcurrency}`);
        return;
      }

      // Find eligible jobs to process
      const eligibleJobs = await this.getEligibleJobs(maxConcurrency - currentActiveCalls);
      
      for (const job of eligibleJobs) {
        try {
          await this.startCall(job);
        } catch (error) {
          console.error(`Error starting call for job ${job.id}:`, error);
          await this.handleCallFailure(job.id, error);
        }
      }

    } finally {
      this.mutex = false;
    }
  }

  private async getEligibleJobs(maxJobs: number) {
    // Get pending jobs using storage interface
    const jobs = await storage.getPendingCallJobs(maxJobs);
    console.log(`Found ${jobs.length} pending jobs to process`);
    return jobs;
  }

  private async startCall(job: any) {
    const DEBUG_DIAGNOSTICS = process.env.DEBUG_DIAGNOSTICS === 'true';
    
    console.log(`🚀 Starting REAL ElevenLabs call for job: ${job.id}`);
    
    // Update job to dialing
    await storage.updateCallJob(job.id, {
      status: 'dialing',
      attempts: job.attempts + 1
    });

    try {
      // Get job details with debugging
      const DEBUG_DIAGNOSTICS = process.env.DEBUG_DIAGNOSTICS === 'true';
      
      if (DEBUG_DIAGNOSTICS) {
        console.log('📋 Fetching job details for:', {
          jobId: job.id,
          campaignId: job.campaignId,
          leadId: job.leadId
        });
      }

      // First get campaign to find userId
      const campaigns = await storage.getCampaigns(''); // Get all campaigns to find this one
      const campaign = campaigns.find((c: any) => c.id === job.campaignId);
      
      if (!campaign) {
        throw new Error(`Campaign not found: ${job.campaignId}`);
      }

      const userId = campaign.userId;
      const lead = await storage.getLeadById(job.leadId, userId);
      const user = await storage.getUser(userId);

      if (DEBUG_DIAGNOSTICS) {
        console.log('📋 Job details fetched:', {
          hasCampaign: !!campaign,
          hasLead: !!lead,
          hasUser: !!user,
          userId: userId
        });
      }

      if (!campaign || !lead || !user) {
        throw new Error(`Missing job details - campaign: ${!!campaign}, lead: ${!!lead}, user: ${!!user}`);
      }

      // Validate phone format
      const toNumber = normalizePhone(lead.phone);
      if (!toNumber.match(/^\+\d{10,15}$/)) {
        await storage.updateCallJob(job.id, { 
          status: 'failed',
          lastError: 'invalid_e164'
        });
        return;
      }

      const fromNumber = user.twilioPhone;
      if (!fromNumber) {
        await storage.updateCallJob(job.id, { 
          status: 'failed',
          lastError: 'no_from_number'
        });
        return;
      }

      const agentId = campaign.agentPresetId || process.env.ELEVENLABS_AGENT_ID;
      if (!agentId) {
        await storage.updateCallJob(job.id, { 
          status: 'failed',
          lastError: 'no_agent_id'
        });
        return;
      }

      console.log(`📞 Initiating outbound call to ${lead.name} (${toNumber}) for campaign: ${campaign.name}`);
      
      if (DEBUG_DIAGNOSTICS) {
        console.log('📋 ElevenLabs call params:', {
          agent_id: agentId,
          to: toNumber,
          from: fromNumber,
          campaign_id: campaign.id,
          job_id: job.id
        });
      }

      // Call ElevenLabs API via Twilio integration for outbound call
      const response = await fetch('https://api.elevenlabs.io/v1/convai/twilio/outbound-call', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': process.env.ELEVENLABS_API_KEY!,
        },
        body: JSON.stringify({
          agent_id: agentId,
          agent_phone_number_id: process.env.ELEVENLABS_PHONE_NUMBER_ID,
          to_number: toNumber,
          conversation_initiation_client_data: {
            systemPrompt: campaign.systemPrompt || "You are a helpful AI assistant making an outbound call.",
            metadata: {
              userId: user.id,
              campaignId: campaign.id,
              leadId: lead.id,
              jobId: job.id,
              leadName: lead.name
            }
          }
        })
      });

      const responseText = await response.text();
      
      if (DEBUG_DIAGNOSTICS) {
        console.log('🎙️ ElevenLabs API response:', {
          status: response.status,
          ok: response.ok,
          body: responseText.substring(0, 200)
        });
      }

      if (!response.ok) {
        const error = `HTTP ${response.status}: ${responseText}`;
        await storage.updateCallJob(job.id, { 
          status: 'pending',
          lastError: error,
          nextRetryAt: new Date(Date.now() + 5 * 60 * 1000) // 5 min backoff
        });
        console.error(`⚠️ Outbound call failed for ${toNumber} - ${error}`);
        return;
      }

      const result = JSON.parse(responseText);
      
      // Check for different possible response fields
      const conversationId = result.conversation_id || result.conversationId || result.id || result.call_id;

      if (!conversationId) {
        if (DEBUG_DIAGNOSTICS) {
          console.error('❌ No conversation ID found in response. Available fields:', Object.keys(result));
          console.error('Full response:', result);
        }
        console.error(`⚠️ Outbound call failed for ${toNumber} - No conversation ID in response`);
        throw new Error('No conversation_id in ElevenLabs response');
      }

      // Create call record with real ElevenLabs data
      const callRecord = await storage.createCall({
        jobId: job.id,
        twilioCallSid: null,
        elevenLabsConversationId: conversationId,
        startedAt: new Date(),
        endedAt: null,
        outcome: 'dialing',
        recordingUrl: null,
        transcriptText: null,
        disposition: null,
        duration: null,
        cost: null
      });

      await storage.updateCallJob(job.id, { status: 'dialing' });

      console.log(`📞 Outbound call created successfully for ${toNumber} (Conversation ID: ${conversationId})`);

    } catch (error: any) {
      console.error(`❌ Call failed for job ${job.id}:`, error.message);
      
      await storage.updateCallJob(job.id, { 
        status: 'failed',
        lastError: error.message
      });

      if (DEBUG_DIAGNOSTICS) {
        console.error('Full error:', error);
      }
    }
  }

  private async getJobDetails(job: any) {
    // Get campaign details
    const { data: campaign } = await supabaseAdmin
      .from('campaigns')
      .select('*')
      .eq('id', job.campaign_id)
      .single();

    return {
      lead: job.leads,
      campaign
    };
  }

  private async startElevenLabsCall({ toNumber, fromNumber, agentId, systemPrompt, metadata }: {
    toNumber: string;
    fromNumber: string;
    agentId: string;
    systemPrompt?: string | null;
    metadata: any;
  }) {
    const elevenLabsApiKey = process.env.ELEVENLABS_API_KEY;
    
    if (!elevenLabsApiKey) {
      throw new Error('ELEVENLABS_API_KEY not configured');
    }

    console.log(`🔥 STARTING REAL ELEVENLABS CALL: ${toNumber}`);
    console.log(`📞 Agent ID: ${agentId}`);
    console.log(`💬 System prompt: ${systemPrompt?.substring(0, 50)}...`);

    // Create a batch call with single recipient
    const batchPayload = {
      agent_id: agentId,
      name: `Call to ${toNumber}`,
      recipients: [
        {
          phone_number: toNumber,
          variables: {
            user_name: metadata.leadName || "Customer",
            campaign_name: metadata.campaignName || "Sales Call",
            ...metadata
          }
        }
      ],
      // Agent configuration overrides if system prompt provided
      ...(systemPrompt && {
        agent_override: {
          prompt: systemPrompt
        }
      })
    };

    console.log('📡 ElevenLabs batch call payload:', JSON.stringify(batchPayload, null, 2));

    const response = await fetch('https://api.elevenlabs.io/v1/convai/batch-calls', {
      method: 'POST',
      headers: {
        'xi-api-key': elevenLabsApiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(batchPayload)
    });

    console.log(`🌐 ElevenLabs batch call response: ${response.status}`);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ ElevenLabs API error:', response.status, errorText);
      throw new Error(`ElevenLabs API error: ${response.status} ${errorText}`);
    }

    const result = await response.json();
    console.log('✅ ElevenLabs batch call created:', result);
    
    return {
      conversation_id: result.batch_id || result.id,
      batch_id: result.batch_id || result.id,
      status: 'created'
    };
  }

  private async handleCallFailure(jobId: string, error: any) {
    const { data: job } = await supabaseAdmin
      .from('call_jobs')
      .select('attempts')
      .eq('id', jobId)
      .single();

    const attempts = job?.attempts || 0;
    const maxAttempts = 3;

    if (attempts >= maxAttempts) {
      // Mark as failed
      await supabaseAdmin
        .from('call_jobs')
        .update({ 
          status: 'failed',
          last_error: error.message || 'Unknown error'
        })
        .eq('id', jobId);
    } else {
      // Retry with exponential backoff
      const backoffSeconds = Math.pow(2, attempts) * 30; // 30s, 1m, 2m
      const retryAt = new Date(Date.now() + backoffSeconds * 1000);
      
      await supabaseAdmin
        .from('call_jobs')
        .update({ 
          status: 'pending',
          scheduled_at: retryAt.toISOString(),
          last_error: error.message || 'Unknown error'
        })
        .eq('id', jobId);

      console.log(`Job ${jobId} retry scheduled for ${retryAt} (attempt ${attempts + 1})`);
    }
  }
}

// Export singleton instance
export const dispatcher = new CallDispatcher();