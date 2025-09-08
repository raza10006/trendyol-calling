import { sql } from "drizzle-orm";
import { pgTable, text, varchar, uuid, boolean, integer, time, timestamp, check } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const usersApp = pgTable("users_app", {
  id: uuid("id").primaryKey(),
  email: text("email").unique().notNull(),
  plan: text("plan").default("free"),
  isActiveSubscriber: boolean("is_active_subscriber").default(false),
  bookingLink: text("booking_link"),
  twilioPhone: text("twilio_phone"),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const leads = pgTable("leads", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => usersApp.id, { onDelete: "cascade" }),
  name: text("name"),
  phone: text("phone").notNull(),
  notes: text("notes"),
  tags: text("tags").array(),
  suppressed: boolean("suppressed").default(false),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const campaigns = pgTable("campaigns", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => usersApp.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  agentPresetId: text("agent_preset_id"),
  systemPrompt: text("system_prompt"),
  maxConcurrency: integer("max_concurrency").default(5),
  windowStart: time("window_start").default("09:00"),
  windowEnd: time("window_end").default("18:00"),
  status: text("status").default("draft"),
  createdAt: timestamp("created_at").default(sql`now()`),
}, (table) => ({
  statusCheck: check("status_check", sql`${table.status} IN ('draft', 'running', 'paused', 'completed')`),
}));

export const callJobs = pgTable("call_jobs", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: uuid("campaign_id").references(() => campaigns.id, { onDelete: "cascade" }),
  leadId: uuid("lead_id").references(() => leads.id, { onDelete: "cascade" }),
  status: text("status").default("pending"),
  attempts: integer("attempts").default(0),
  lastError: text("last_error"),
  scheduledAt: timestamp("scheduled_at"),
  createdAt: timestamp("created_at").default(sql`now()`),
  updatedAt: timestamp("updated_at").default(sql`now()`),
}, (table) => ({
  statusCheck: check("status_check", sql`${table.status} IN ('pending', 'dialing', 'live', 'completed', 'failed', 'scheduled')`),
}));

export const calls = pgTable("calls", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: uuid("job_id").references(() => callJobs.id, { onDelete: "cascade" }),
  twilioCallSid: text("twilio_call_sid"),
  elevenLabsConversationId: text("elevenlabs_conversation_id"),
  // Analytics fields
  conversationId: text("conversation_id"), // provider session/conv id
  agentSessionId: text("agent_session_id"), // EL live session id
  costCents: integer("cost_cents"), // cost in cents
  currency: text("currency").default("USD"),
  durationSeconds: integer("duration_seconds"), // duration in seconds
  summary: text("summary"), // short auto-summary
  // Existing fields
  startedAt: timestamp("started_at"),
  endedAt: timestamp("ended_at"),
  outcome: text("outcome"),
  recordingUrl: text("recording_url"),
  transcriptText: text("transcript_text"),
  disposition: text("disposition"),
  duration: integer("duration"), // kept for backward compatibility
  cost: text("cost"), // kept for backward compatibility
  createdAt: timestamp("created_at").default(sql`now()`),
}, (table) => ({
  dispositionCheck: check("disposition_check", sql`${table.disposition} IN ('interested', 'callback', 'not_interested', 'bad_number', 'voicemail')`),
}));

export const suppression = pgTable("suppression", {
  userId: uuid("user_id").references(() => usersApp.id, { onDelete: "cascade" }),
  phone: text("phone"),
}, (table) => ({
  pk: sql`PRIMARY KEY (${table.userId}, ${table.phone})`,
}));

// Insert schemas
export const insertUserAppSchema = createInsertSchema(usersApp).omit({
  createdAt: true,
});

export const insertLeadSchema = createInsertSchema(leads).omit({
  id: true,
  createdAt: true,
});

export const insertCampaignSchema = createInsertSchema(campaigns).omit({
  id: true,
  createdAt: true,
});

export const insertCallJobSchema = createInsertSchema(callJobs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCallSchema = createInsertSchema(calls).omit({
  id: true,
  createdAt: true,
});

export const insertSuppressionSchema = createInsertSchema(suppression);

// Types
export type UserApp = typeof usersApp.$inferSelect;
export type InsertUserApp = z.infer<typeof insertUserAppSchema>;

export type Lead = typeof leads.$inferSelect;
export type InsertLead = z.infer<typeof insertLeadSchema>;

export type Campaign = typeof campaigns.$inferSelect;
export type InsertCampaign = z.infer<typeof insertCampaignSchema>;

export type CallJob = typeof callJobs.$inferSelect;
export type InsertCallJob = z.infer<typeof insertCallJobSchema>;

export type Call = typeof calls.$inferSelect;
export type InsertCall = z.infer<typeof insertCallSchema>;

export type Suppression = typeof suppression.$inferSelect;
export type InsertSuppression = z.infer<typeof insertSuppressionSchema>;
