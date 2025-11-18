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

  // Import CSV file (multipart)
  importCsvFile: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    
    return fetch('/api/leads/import-file', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer dev-token`,
      },
      body: formData
    }).then(response => {
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return response.json();
    });
  },

  // Import CSV and start campaign (multipart)
  importCsvAndStartCampaign: async (file: File, campaignData: {
    name: string;
    agent_preset_id?: string;
    system_prompt?: string;
    max_concurrency?: number;
    window_start?: string;
    window_end?: string;
  }) => {
    const formData = new FormData();
    formData.append('file', file);
    
    // Add campaign data to form
    Object.entries(campaignData).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, value.toString());
      }
    });
    
    return fetch('/api/campaigns/import-and-start', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer dev-token`,
      },
      body: formData
    }).then(async response => {
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.message || `HTTP error! status: ${response.status}`;
        throw new Error(errorMessage);
      }
      return response.json();
    });
  },

  suppressLead: (id: string) => 
    apiRequest("POST", `/api/leads/${id}/suppress`),

  // Instant call - call a single phone number immediately
  instantCall: (phone: string, name?: string, systemPrompt?: string) => 
    apiRequest("POST", "/api/calls/instant", { phone, name, systemPrompt }),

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
