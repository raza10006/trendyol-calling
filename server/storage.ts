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

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is required");
}

if (!connectionString.startsWith('postgres://') && !connectionString.startsWith('postgresql://')) {
  throw new Error(`Invalid DATABASE_URL format. Expected a PostgreSQL connection string like:
postgresql://user:password@host:port/database

Current value appears to be just a password. Please provide the full connection string from Supabase.
Go to your Supabase project > Connect > Connection string > Transaction pooler`);
}

const client = postgres(connectionString);
export const db = drizzle(client);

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
  getCallsByJobId(jobId: string): Promise<Call[]>;

  // Suppression
  isPhoneSuppressed(userId: string, phone: string): Promise<boolean>;
  addSuppression(suppression: InsertSuppression): Promise<Suppression>;

  // Analytics
  getCampaignStats(campaignId: string): Promise<any>;
  getUserStats(userId: string): Promise<any>;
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
      id: crypto.randomUUID()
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

export const storage = new DatabaseStorage();
