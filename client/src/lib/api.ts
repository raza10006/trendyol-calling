import { apiRequest } from "./queryClient";

export const api = {
  // Auth
  getOrCreateUser: (email: string) => 
    apiRequest("POST", "/api/auth/user", { email }),

  // Billing
  createCheckoutSession: () => 
    apiRequest("POST", "/api/billing/create-checkout-session"),

  // Numbers
  allocateNumber: () => 
    apiRequest("POST", "/api/numbers/allocate"),

  // Leads
  getLeads: (page = 1, limit = 50) => 
    apiRequest("GET", `/api/leads?page=${page}&limit=${limit}`),
  
  importLeads: (leads: any[]) => 
    apiRequest("POST", "/api/leads/import", { leads }),

  // Campaigns
  getCampaigns: () => 
    apiRequest("GET", "/api/campaigns"),
  
  createCampaign: (campaign: any) => 
    apiRequest("POST", "/api/campaigns", campaign),
  
  startCampaign: (id: string) => 
    apiRequest("POST", `/api/campaigns/${id}/start`),
  
  pauseCampaign: (id: string) => 
    apiRequest("POST", `/api/campaigns/${id}/pause`),
  
  getCampaignStats: (id: string) => 
    apiRequest("GET", `/api/campaigns/${id}/stats`),

  // Actions
  sendSMS: (leadId: string, body: string) => 
    apiRequest("POST", "/api/actions/send-sms", { leadId, body }),
  
  markDisposition: (jobId: string, disposition: string, notes?: string) => 
    apiRequest("POST", "/api/actions/mark-disposition", { jobId, disposition, notes }),
  
  scheduleCallback: (leadId: string, isoDatetime: string) => 
    apiRequest("POST", "/api/actions/schedule-callback", { leadId, isoDatetime }),

  // User stats
  getUserStats: () => 
    apiRequest("GET", "/api/user/stats"),
};
