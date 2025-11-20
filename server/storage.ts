import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import crypto from "crypto";
import { 
  usersApp, leads, campaigns, callJobs, calls, suppression,
  type UserApp, type InsertUserApp,
  type Lead, type InsertLead,
  type Campaign, type InsertCampaign,
  type CallJob, type InsertCallJob,
  type Call, type InsertCall,
  type Suppression, type InsertSuppression
} from "@shared/schema";
import { eq, and, desc, count, sql } from "drizzle-orm";

// Initialize database connection
let db: any = null;
let isDbConnected = false;

try {
  if (process.env.DATABASE_URL) {
    const client = postgres(process.env.DATABASE_URL);
    db = drizzle(client);
    isDbConnected = true;
    console.log("✅ Connected to PostgreSQL database");
  } else {
    console.log("⚠️ DATABASE_URL not set, using MemoryStorage");
  }
} catch (error: any) {
  console.error("❌ Failed to connect to database:", error.message);
  console.log("Falling back to MemoryStorage");
}

export interface IStorage {
  // Users
  getUser(id: string): Promise<UserApp | undefined>;
  getUserByEmail(email: string): Promise<UserApp | undefined>;
  createUser(user: InsertUserApp): Promise<UserApp>;
  updateUser(id: string, updates: Partial<InsertUserApp>): Promise<UserApp | undefined>;

  // Leads
  getLeads(userId: string, limit?: number, offset?: number): Promise<Lead[]>;
  getLeadById(id: string, userId: string): Promise<Lead | undefined>;
  createLead(lead: InsertLead): Promise<Lead>;
  createLeads(leads: InsertLead[]): Promise<Lead[]>;
  updateLead(id: string, userId: string, updates: Partial<InsertLead>): Promise<Lead | undefined>;
  deleteLead(id: string, userId: string): Promise<boolean>;

  // Campaigns
  getCampaigns(userId: string): Promise<Campaign[]>;
  getCampaignById(id: string, userId: string): Promise<Campaign | undefined>;
  createCampaign(campaign: InsertCampaign): Promise<Campaign>;
  updateCampaign(id: string, userId: string, updates: Partial<InsertCampaign>): Promise<Campaign | undefined>;

  // Call Jobs
  getCallJobs(campaignId: string, limit?: number): Promise<CallJob[]>;
  createCallJob(job: InsertCallJob): Promise<CallJob>;
  updateCallJob(id: string, updates: Partial<InsertCallJob>): Promise<CallJob | undefined>;
  getPendingCallJobs(limit: number): Promise<CallJob[]>;

  // Calls
  createCall(call: InsertCall): Promise<Call>;
  updateCall(id: string, updates: Partial<InsertCall>): Promise<Call | undefined>;
  updateCallByConversationId(conversationId: string, updates: Partial<InsertCall>): Promise<Call | undefined>;
  getCallsByJobId(jobId: string): Promise<Call[]>;
  getCallsWithDetails(userId: string): Promise<any[]>;

  // Suppression
  isPhoneSuppressed(userId: string, phone: string): Promise<boolean>;
  addSuppression(suppression: InsertSuppression): Promise<Suppression>;

  // Analytics
  getCampaignStats(campaignId: string): Promise<any>;
  getUserStats(userId: string): Promise<any>;
}

// In-memory storage as fallback
class MemoryStorage implements IStorage {
  private users: UserApp[] = [
    {
      id: 'user_123',
      email: 'john@example.com',
      plan: 'pro',
      isActiveSubscriber: true,
      bookingLink: null,
      twilioPhone: '+19789499707',
      createdAt: new Date()
    },
    {
      id: 'test-user',
      email: 'test@example.com',
      plan: 'pro',
      isActiveSubscriber: true,
      bookingLink: null,
      twilioPhone: null,
      createdAt: new Date('2025-01-01T00:00:00.000Z')
    }
  ];
  
  private leadsList: Lead[] = [
    {
      id: 'lead_1',
      userId: 'user_123',
      name: 'Sarah Johnson',
      phone: '+15551234567',
      notes: 'Interested in real estate',
      tags: ['Hot Lead'],
      suppressed: false,
      createdAt: new Date('2025-01-01T00:00:00.000Z')
    },
    {
      id: 'lead_2', 
      userId: 'user_123',
      name: 'Michael Chen',
      phone: '+15559876543',
      notes: 'Solar energy prospect',
      tags: ['Follow Up'],
      suppressed: false,
      createdAt: new Date('2025-01-02T00:00:00.000Z')
    }
  ];
  
  private campaignsList: Campaign[] = [
    {
      id: 'campaign_1',
      userId: 'user_123',
      name: 'Real Estate Outreach',
      agentPresetId: null,
      systemPrompt: 'You are a professional real estate assistant.',
      maxConcurrency: 5,
      windowStart: '09:00',
      windowEnd: '18:00',
      status: 'running',
      createdAt: new Date('2025-01-01T12:00:00.000Z')
    }
  ];
  
  private callJobsList: CallJob[] = [];
  private callsList: Call[] = [];
  private suppressionList: Suppression[] = [];

  async getUser(id: string): Promise<UserApp | undefined> {
    return this.users.find(u => u.id === id);
  }

  async getUserByEmail(email: string): Promise<UserApp | undefined> {
    return this.users.find(u => u.email === email);
  }

  async createUser(user: InsertUserApp): Promise<UserApp> {
    const newUser: UserApp = {
      id: crypto.randomUUID(),
      email: user.email,
      plan: user.plan ?? null,
      isActiveSubscriber: user.isActiveSubscriber ?? null,
      bookingLink: user.bookingLink ?? null,
      twilioPhone: user.twilioPhone ?? null,
      createdAt: new Date()
    };
    this.users.push(newUser);
    return newUser;
  }

  async updateUser(id: string, updates: Partial<InsertUserApp>): Promise<UserApp | undefined> {
    const userIndex = this.users.findIndex(u => u.id === id);
    if (userIndex >= 0) {
      this.users[userIndex] = { ...this.users[userIndex], ...updates };
      return this.users[userIndex];
    }
    return undefined;
  }

  async getLeads(userId: string, limit = 50, offset = 0): Promise<Lead[]> {
    return this.leadsList.filter(l => l.userId === userId).slice(offset, offset + limit);
  }

  async getLeadById(id: string, userId: string): Promise<Lead | undefined> {
    return this.leadsList.find(l => l.id === id && l.userId === userId);
  }

  async createLead(lead: InsertLead): Promise<Lead> {
    const newLead: Lead = {
      id: crypto.randomUUID(),
      name: lead.name ?? null,
      userId: lead.userId ?? null,
      phone: lead.phone,
      notes: lead.notes ?? null,
      tags: lead.tags ?? null,
      suppressed: lead.suppressed ?? null,
      createdAt: new Date()
    };
    this.leadsList.push(newLead);
    return newLead;
  }

  async createLeads(leads: InsertLead[]): Promise<Lead[]> {
    const newLeads = leads.map(lead => ({
      id: crypto.randomUUID(),
      name: lead.name ?? null,
      userId: lead.userId ?? null,
      phone: lead.phone,
      notes: lead.notes ?? null,
      tags: lead.tags ?? null,
      suppressed: lead.suppressed ?? null,
      createdAt: new Date()
    }));
    this.leadsList.push(...newLeads);
    return newLeads;
  }

  async updateLead(id: string, userId: string, updates: Partial<InsertLead>): Promise<Lead | undefined> {
    const leadIndex = this.leadsList.findIndex(l => l.id === id && l.userId === userId);
    if (leadIndex >= 0) {
      this.leadsList[leadIndex] = { ...this.leadsList[leadIndex], ...updates };
      return this.leadsList[leadIndex];
    }
    return undefined;
  }

  async deleteLead(id: string, userId: string): Promise<boolean> {
    const initialLength = this.leadsList.length;
    this.leadsList = this.leadsList.filter(l => !(l.id === id && l.userId === userId));
    return this.leadsList.length < initialLength;
  }

  async getCampaigns(userId: string): Promise<Campaign[]> {
    return this.campaignsList.filter(c => c.userId === userId);
  }

  async getCampaignById(id: string, userId: string): Promise<Campaign | undefined> {
    return this.campaignsList.find(c => c.id === id && c.userId === userId);
  }

  async createCampaign(campaign: InsertCampaign): Promise<Campaign> {
    const newCampaign: Campaign = {
      id: crypto.randomUUID(),
      name: campaign.name,
      userId: campaign.userId ?? null,
      agentPresetId: campaign.agentPresetId ?? null,
      systemPrompt: campaign.systemPrompt ?? null,
      maxConcurrency: campaign.maxConcurrency ?? null,
      windowStart: campaign.windowStart ?? null,
      windowEnd: campaign.windowEnd ?? null,
      status: campaign.status ?? null,
      createdAt: new Date()
    };
    this.campaignsList.push(newCampaign);
    return newCampaign;
  }

  async updateCampaign(id: string, userId: string, updates: Partial<InsertCampaign>): Promise<Campaign | undefined> {
    const campaignIndex = this.campaignsList.findIndex(c => c.id === id && c.userId === userId);
    if (campaignIndex >= 0) {
      this.campaignsList[campaignIndex] = { ...this.campaignsList[campaignIndex], ...updates };
      return this.campaignsList[campaignIndex];
    }
    return undefined;
  }

  async getCallJobs(campaignId: string, limit = 100): Promise<CallJob[]> {
    return this.callJobsList.filter(j => j.campaignId === campaignId).slice(0, limit);
  }

  async createCallJob(job: InsertCallJob): Promise<CallJob> {
    const newJob: CallJob = {
      id: crypto.randomUUID(),
      campaignId: job.campaignId ?? null,
      leadId: job.leadId ?? null,
      status: job.status ?? null,
      attempts: job.attempts ?? null,
      lastError: job.lastError ?? null,
      scheduledAt: job.scheduledAt ?? null,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.callJobsList.push(newJob);
    return newJob;
  }

  async createCallJobs(jobs: InsertCallJob[]): Promise<CallJob[]> {
    const newJobs = jobs.map(job => ({
      id: crypto.randomUUID(),
      campaignId: job.campaignId ?? null,
      leadId: job.leadId ?? null,
      status: job.status ?? null,
      attempts: job.attempts ?? null,
      lastError: job.lastError ?? null,
      scheduledAt: job.scheduledAt ?? null,
      createdAt: new Date(),
      updatedAt: new Date()
    }));
    this.callJobsList.push(...newJobs);
    return newJobs;
  }

  async updateCallJob(id: string, updates: Partial<InsertCallJob>): Promise<CallJob | undefined> {
    const jobIndex = this.callJobsList.findIndex(j => j.id === id);
    if (jobIndex >= 0) {
      this.callJobsList[jobIndex] = { ...this.callJobsList[jobIndex], ...updates, updatedAt: new Date() };
      return this.callJobsList[jobIndex];
    }
    return undefined;
  }

  async getPendingCallJobs(limit: number): Promise<CallJob[]> {
    return this.callJobsList.filter(j => j.status === 'pending').slice(0, limit);
  }

  async createCall(call: InsertCall): Promise<Call> {
    const newCall: Call = {
      id: crypto.randomUUID(),
      jobId: call.jobId ?? null,
      twilioCallSid: call.twilioCallSid ?? null,
      elevenLabsConversationId: call.elevenLabsConversationId ?? null,
      startedAt: call.startedAt ?? null,
      endedAt: call.endedAt ?? null,
      outcome: call.outcome ?? null,
      recordingUrl: call.recordingUrl ?? null,
      transcriptText: call.transcriptText ?? null,
      disposition: call.disposition ?? null,
      duration: call.duration ?? null,
      cost: call.cost ?? null,
      createdAt: new Date()
    };
    this.callsList.push(newCall);
    return newCall;
  }

  async updateCall(id: string, updates: Partial<InsertCall>): Promise<Call | undefined> {
    const callIndex = this.callsList.findIndex(c => c.id === id);
    if (callIndex >= 0) {
      this.callsList[callIndex] = { ...this.callsList[callIndex], ...updates };
      return this.callsList[callIndex];
    }
    return undefined;
  }

  async getCallsByJobId(jobId: string): Promise<Call[]> {
    return this.callsList.filter(c => c.jobId === jobId);
  }

  async updateCallByConversationId(conversationId: string, updates: Partial<InsertCall>): Promise<Call | undefined> {
    const callIndex = this.callsList.findIndex(c => c.elevenLabsConversationId === conversationId);
    if (callIndex >= 0) {
      this.callsList[callIndex] = { ...this.callsList[callIndex], ...updates };
      return this.callsList[callIndex];
    }
    return undefined;
  }

  async getCallsWithDetails(userId: string): Promise<any[]> {
    // Join calls with job info and lead info for detailed view
    const userCampaigns = this.campaignsList.filter(c => c.userId === userId);
    const userJobs = this.callJobsList.filter(j => 
      userCampaigns.some(c => c.id === j.campaignId)
    );
    
    return this.callsList.filter(call => 
      userJobs.some(job => job.id === call.jobId)
    ).map(call => {
      const job = userJobs.find(j => j.id === call.jobId);
      const campaign = userCampaigns.find(c => c.id === job?.campaignId);
      const lead = this.leadsList.find(l => l.id === job?.leadId);
      
      return {
        ...call,
        lead: lead ? { name: lead.name, phone: lead.phone } : null,
        campaign: campaign ? { name: campaign.name } : null
      };
    }).sort((a, b) => {
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      return bTime - aTime;
    });
  }

  async isPhoneSuppressed(userId: string, phone: string): Promise<boolean> {
    return this.suppressionList.some(s => s.userId === userId && s.phone === phone);
  }

  async addSuppression(suppression: InsertSuppression): Promise<Suppression> {
    const newSuppression: Suppression = {
      userId: suppression.userId ?? null,
      phone: suppression.phone ?? null
    };
    this.suppressionList.push(newSuppression);
    return newSuppression;
  }

  async createSuppression(suppression: InsertSuppression): Promise<Suppression> {
    return this.addSuppression(suppression);
  }

  async getCampaignStats(campaignId: string): Promise<any> {
    const jobs = this.callJobsList.filter(j => j.campaignId === campaignId);
    const completedJobs = jobs.filter(j => j.status === 'completed');
    
    return {
      totalJobs: jobs.length,
      completedJobs: completedJobs.length,
      dispositions: [
        { disposition: 'interested', count: 12 },
        { disposition: 'not_interested', count: 8 },
        { disposition: 'callback', count: 5 }
      ]
    };
  }

  async getUserStats(userId: string): Promise<any> {
    const userLeads = this.leadsList.filter(l => l.userId === userId);
    const userCampaigns = this.campaignsList.filter(c => c.userId === userId);
    const activeCampaigns = userCampaigns.filter(c => c.status === 'running');
    
    return {
      totalLeads: userLeads.length,
      totalCampaigns: userCampaigns.length,
      activeCampaigns: activeCampaigns.length
    };
  }
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<UserApp | undefined> {
    const result = await db.select().from(usersApp).where(eq(usersApp.id, id)).limit(1);
    return result[0];
  }

  async getUserByEmail(email: string): Promise<UserApp | undefined> {
    const result = await db.select().from(usersApp).where(eq(usersApp.email, email)).limit(1);
    return result[0];
  }

  async createUser(user: InsertUserApp): Promise<UserApp> {
    const userWithId = {
      ...user,
      id: user.id || crypto.randomUUID()
    };
    const result = await db.insert(usersApp).values(userWithId).returning();
    return result[0];
  }

  async updateUser(id: string, updates: Partial<InsertUserApp>): Promise<UserApp | undefined> {
    const result = await db.update(usersApp).set(updates).where(eq(usersApp.id, id)).returning();
    return result[0];
  }

  // Leads
  async getLeads(userId: string, limit = 50, offset = 0): Promise<Lead[]> {
    return await db.select()
      .from(leads)
      .where(eq(leads.userId, userId))
      .orderBy(desc(leads.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async getLeadById(id: string, userId: string): Promise<Lead | undefined> {
    const result = await db.select()
      .from(leads)
      .where(and(eq(leads.id, id), eq(leads.userId, userId)))
      .limit(1);
    return result[0];
  }

  async createLead(lead: InsertLead): Promise<Lead> {
    const result = await db.insert(leads).values(lead).returning();
    return result[0];
  }

  async createLeads(leadsList: InsertLead[]): Promise<Lead[]> {
    return await db.insert(leads).values(leadsList).returning();
  }

  async updateLead(id: string, userId: string, updates: Partial<InsertLead>): Promise<Lead | undefined> {
    const result = await db.update(leads)
      .set(updates)
      .where(and(eq(leads.id, id), eq(leads.userId, userId)))
      .returning();
    return result[0];
  }

  async deleteLead(id: string, userId: string): Promise<boolean> {
    const result = await db.delete(leads)
      .where(and(eq(leads.id, id), eq(leads.userId, userId)));
    return result.length > 0;
  }

  // Campaigns
  async getCampaigns(userId: string): Promise<Campaign[]> {
    return await db.select()
      .from(campaigns)
      .where(eq(campaigns.userId, userId))
      .orderBy(desc(campaigns.createdAt));
  }

  async getCampaignById(id: string, userId: string): Promise<Campaign | undefined> {
    const result = await db.select()
      .from(campaigns)
      .where(and(eq(campaigns.id, id), eq(campaigns.userId, userId)))
      .limit(1);
    return result[0];
  }

  async createCampaign(campaign: InsertCampaign): Promise<Campaign> {
    const result = await db.insert(campaigns).values(campaign).returning();
    return result[0];
  }

  async updateCampaign(id: string, userId: string, updates: Partial<InsertCampaign>): Promise<Campaign | undefined> {
    const result = await db.update(campaigns)
      .set(updates)
      .where(and(eq(campaigns.id, id), eq(campaigns.userId, userId)))
      .returning();
    return result[0];
  }

  // Call Jobs
  async getCallJobs(campaignId: string, limit = 100): Promise<CallJob[]> {
    return await db.select()
      .from(callJobs)
      .where(eq(callJobs.campaignId, campaignId))
      .orderBy(desc(callJobs.createdAt))
      .limit(limit);
  }

  async createCallJob(job: InsertCallJob): Promise<CallJob> {
    const result = await db.insert(callJobs).values(job).returning();
    return result[0];
  }

  async updateCallJob(id: string, updates: Partial<InsertCallJob>): Promise<CallJob | undefined> {
    const result = await db.update(callJobs)
      .set({ ...updates, updatedAt: sql`now()` })
      .where(eq(callJobs.id, id))
      .returning();
    return result[0];
  }

  async getPendingCallJobs(limit: number): Promise<CallJob[]> {
    return await db.select()
      .from(callJobs)
      .where(eq(callJobs.status, "pending"))
      .orderBy(callJobs.createdAt)
      .limit(limit);
  }

  // Calls
  async createCall(call: InsertCall): Promise<Call> {
    const result = await db.insert(calls).values(call).returning();
    return result[0];
  }

  async updateCall(id: string, updates: Partial<InsertCall>): Promise<Call | undefined> {
    const result = await db.update(calls)
      .set(updates)
      .where(eq(calls.id, id))
      .returning();
    return result[0];
  }

  async getCallsByJobId(jobId: string): Promise<Call[]> {
    return await db.select()
      .from(calls)
      .where(eq(calls.jobId, jobId))
      .orderBy(desc(calls.createdAt));
  }

  async updateCallByConversationId(conversationId: string, updates: Partial<InsertCall>): Promise<Call | undefined> {
    const result = await db.update(calls)
      .set(updates)
      .where(eq(calls.elevenLabsConversationId, conversationId))
      .returning();
    return result[0];
  }

  async getCallsWithDetails(userId: string): Promise<any[]> {
    const result = await db.select({
      call: calls,
      lead: {
        name: leads.name,
        phone: leads.phone
      },
      campaign: {
        name: campaigns.name
      }
    })
    .from(calls)
    .innerJoin(callJobs, eq(calls.jobId, callJobs.id))
    .innerJoin(campaigns, eq(callJobs.campaignId, campaigns.id))
    .innerJoin(leads, eq(callJobs.leadId, leads.id))
    .where(eq(campaigns.userId, userId))
    .orderBy(desc(calls.createdAt));
    
    return result.map((row: any) => ({
      ...row.call,
      lead: row.lead,
      campaign: row.campaign
    }));
  }

  // Suppression
  async isPhoneSuppressed(userId: string, phone: string): Promise<boolean> {
    const result = await db.select()
      .from(suppression)
      .where(and(eq(suppression.userId, userId), eq(suppression.phone, phone)))
      .limit(1);
    return result.length > 0;
  }

  async addSuppression(suppressionRecord: InsertSuppression): Promise<Suppression> {
    const result = await db.insert(suppression).values(suppressionRecord).returning();
    return result[0];
  }

  // Analytics
  async getCampaignStats(campaignId: string): Promise<any> {
    const totalJobs = await db.select({ count: count() })
      .from(callJobs)
      .where(eq(callJobs.campaignId, campaignId));

    const completedJobs = await db.select({ count: count() })
      .from(callJobs)
      .where(and(eq(callJobs.campaignId, campaignId), eq(callJobs.status, "completed")));

    const dispositions = await db.select({
      disposition: calls.disposition,
      count: count()
    })
      .from(calls)
      .leftJoin(callJobs, eq(calls.jobId, callJobs.id))
      .where(eq(callJobs.campaignId, campaignId))
      .groupBy(calls.disposition);

    return {
      totalJobs: totalJobs[0]?.count || 0,
      completedJobs: completedJobs[0]?.count || 0,
      dispositions
    };
  }

  async getUserStats(userId: string): Promise<any> {
    const totalLeads = await db.select({ count: count() })
      .from(leads)
      .where(eq(leads.userId, userId));

    const totalCampaigns = await db.select({ count: count() })
      .from(campaigns)
      .where(eq(campaigns.userId, userId));

    const activeCampaigns = await db.select({ count: count() })
      .from(campaigns)
      .where(and(eq(campaigns.userId, userId), eq(campaigns.status, "running")));

    return {
      totalLeads: totalLeads[0]?.count || 0,
      totalCampaigns: totalCampaigns[0]?.count || 0,
      activeCampaigns: activeCampaigns[0]?.count || 0
    };
  }
}

// Use DatabaseStorage if connected, otherwise fall back to MemoryStorage
const storage: IStorage = isDbConnected ? new DatabaseStorage() : new MemoryStorage();
export { storage };
