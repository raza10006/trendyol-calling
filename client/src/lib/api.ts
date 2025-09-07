import { apiRequest } from "./queryClient";

export const api = {
  // Users  
  getUser: () => 
    apiRequest("GET", "/api/users/me"),

  updateBookingLink: (booking_link: string) => 
    apiRequest("POST", "/api/users/booking-link", { booking_link }),

  // Numbers
  allocateNumber: () => 
    apiRequest("POST", "/api/numbers/allocate"),

  // Leads
  getLeads: (page = 1, limit = 50, search?: string) => 
    apiRequest("GET", `/api/leads?page=${page}&limit=${limit}${search ? `&search=${encodeURIComponent(search)}` : ''}`),
  
  importLeads: (leads: any[]) => 
    apiRequest("POST", "/api/leads/import", { leads }),

  importAndCall: (leads: any[], campaignName: string, systemPrompt?: string, maxConcurrency?: number) => 
    apiRequest("POST", "/api/leads/import-and-call", { leads, campaignName, systemPrompt, maxConcurrency }),

  suppressLead: (id: string) => 
    apiRequest("POST", `/api/leads/${id}/suppress`),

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
  sendSMS: (leadId?: string, phone?: string, body?: string) => 
    apiRequest("POST", "/api/actions/send-sms", { leadId, phone, body }),
  
  markDisposition: (jobId: string, disposition: string, notes?: string) => 
    apiRequest("POST", "/api/actions/mark-disposition", { jobId, disposition, notes }),
  
  scheduleCallback: (leadId?: string, jobId?: string, isoDatetime?: string) => 
    apiRequest("POST", "/api/actions/schedule-callback", { leadId, jobId, isoDatetime }),
};
