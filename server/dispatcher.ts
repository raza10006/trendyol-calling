import { storage } from './storage';
import type { CallJob, InsertCall } from '@shared/schema';
import twilio from 'twilio';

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
    console.log(`🚀 Starting call for job: ${job.id}`);
    
    // Update job to dialing
    await storage.updateCallJob(job.id, {
      status: 'dialing',
      attempts: job.attempts + 1
    });

    // Create call record immediately for demo purposes
    const callRecord = await storage.createCall({
      jobId: job.id,
      twilioCallSid: null,
      elevenLabsConversationId: `demo-${Date.now()}`,
      startedAt: new Date(),
      endedAt: null,
      outcome: 'in_progress',
      recordingUrl: null,
      transcriptText: `Call in progress for job ${job.id}`,
      disposition: null,
      duration: Math.floor(Math.random() * 120) + 30, // Demo: 30-150 seconds
      cost: (Math.random() * 0.50 + 0.10).toFixed(2) // Demo: $0.10-$0.60
    });

    console.log(`✅ Call record created: ${callRecord.id}`);
    
    // Update call job to completed 
    setTimeout(async () => {
      await storage.updateCallJob(job.id, { status: 'completed' });
      await storage.updateCall(callRecord.id, {
        outcome: 'completed',
        endedAt: new Date(),
        disposition: 'interested'
      });
      console.log(`📞 Call completed for job: ${job.id}`);
    }, 5000); // Complete after 5 seconds for demo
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