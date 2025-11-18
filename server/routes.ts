import { Express } from "express";
import { createServer, type Server } from "http";

// Normalize phone to E.164 format
function normalizePhone(countryCode: string, phoneNumber: string): string {
  // Remove all non-digit characters
  const cleanedNumber = phoneNumber.replace(/[^\d]/g, '');
  const cleanedCode = countryCode.replace(/[^\d+]/g, '');
  
  // Ensure country code starts with +
  const code = cleanedCode.startsWith('+') ? cleanedCode : `+${cleanedCode}`;
  
  // Combine country code and number
  return `${code}${cleanedNumber}`;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Health check
  app.get("/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // POST /api/outbound-call - Initiate an outbound call via ElevenLabs
  app.post("/api/outbound-call", async (req, res) => {
    try {
      const { countryCode, phoneNumber } = req.body;

      if (!countryCode || !phoneNumber) {
        return res.status(400).json({ 
          success: false, 
          error: "Country code and phone number are required" 
        });
      }

      // Format E.164 and remove spaces
      const e164 = `${countryCode}${phoneNumber}`.replace(/\s+/g, "");

      console.log("📞 Outbound Number:", e164);

      const payload = {
        agent_id: process.env.ELEVENLABS_AGENT_ID,
        phone_number: e164,
        metadata: {
          source: "Mashreq Dubai Outbound Portal"
        }
      };

      console.log("➡ PAYLOAD BEING SENT TO ELEVENLABS:");
      console.log(JSON.stringify(payload, null, 2));

      const apiKey = process.env.ELEVENLABS_API_KEY;
      
      if (!apiKey) {
        return res.status(500).json({
          success: false,
          error: "ElevenLabs API key not configured"
        });
      }

      const response = await fetch(
        "https://api.elevenlabs.io/v1/conversational-calls/outbound",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "xi-api-key": apiKey
          },
          body: JSON.stringify(payload)
        }
      );

      const data = await response.json();

      console.log("⬅ ELEVENLABS RESPONSE:", data);

      if (!response.ok) {
        return res.status(500).json({
          success: false,
          error: data
        });
      }

      return res.json({
        success: true,
        conversationId: data.conversation_id
      });

    } catch (error: any) {
      console.error("❌ SERVER ERROR:", error);
      return res.status(500).json({
        success: false,
        error: "Internal server error"
      });
    }
  });

  // GET /api/call-status/:conversationId - Get call status
  app.get("/api/call-status/:conversationId", async (req, res) => {
    try {
      const { conversationId } = req.params;
      const apiKey = process.env.ELEVENLABS_API_KEY;

      if (!apiKey) {
        return res.status(500).json({ error: "ElevenLabs API key not configured" });
      }

      const endpoint = `https://api.elevenlabs.io/v1/agents/conversations/${conversationId}`;
      console.log('🔗 Status Endpoint:', endpoint);

      // Fetch call status from ElevenLabs
      const response = await fetch(endpoint, {
        headers: {
          "xi-api-key": apiKey,
        },
      });

      console.log('📡 Status Response Status:', response.status);
      const responseText = await response.text();
      console.log('📡 Status Response Body:', responseText);

      if (!response.ok) {
        console.error(`❌ Failed to fetch call status: ${response.status} - ${responseText}`);
        return res.status(response.status).json({ 
          error: `Failed to fetch call status: ${responseText}` 
        });
      }

      const data = JSON.parse(responseText);
      
      // Map ElevenLabs status to friendly status
      let status = "idle";
      const rawStatus = data.status || data.state || "unknown";
      
      switch (rawStatus.toLowerCase()) {
        case "processing":
        case "queued":
          status = "dialing";
          break;
        case "ringing":
          status = "ringing";
          break;
        case "active":
        case "in_progress":
        case "ongoing":
          status = "in_progress";
          break;
        case "done":
        case "completed":
        case "ended":
          status = "completed";
          break;
        case "no_answer":
        case "unanswered":
          status = "no_answer";
          break;
        case "failed":
        case "error":
          status = "error";
          break;
        default:
          status = rawStatus;
      }

      res.json({
        status,
        rawStatus
      });

    } catch (error: any) {
      console.error('❌ Error fetching call status:', error);
      res.status(500).json({ error: error.message || "Failed to fetch call status" });
    }
  });

  // GET /api/transcription/:conversationId - Get call transcription and summary
  app.get("/api/transcription/:conversationId", async (req, res) => {
    try {
      const { conversationId } = req.params;
      const apiKey = process.env.ELEVENLABS_API_KEY;

      if (!apiKey) {
        return res.status(500).json({ error: "ElevenLabs API key not configured" });
      }

      const endpoint = `https://api.elevenlabs.io/v1/agents/conversations/${conversationId}/transcript`;
      console.log('🔗 Transcript Endpoint:', endpoint);

      // Fetch call transcript from ElevenLabs
      const response = await fetch(endpoint, {
        headers: {
          "xi-api-key": apiKey,
        },
      });

      console.log('📡 Transcript Response Status:', response.status);
      const responseText = await response.text();
      console.log('📡 Transcript Response Body:', responseText);

      if (!response.ok) {
        console.error(`❌ Failed to fetch transcription: ${response.status} - ${responseText}`);
        return res.status(response.status).json({ 
          error: `Failed to fetch transcription: ${responseText}` 
        });
      }

      const data = JSON.parse(responseText);
      
      // Extract transcript messages
      const messages = [];
      if (data.transcript && Array.isArray(data.transcript)) {
        for (const item of data.transcript) {
          messages.push({
            role: item.role === 'agent' ? 'agent' : 'user',
            text: item.message || item.text || ''
          });
        }
      }

      // Build summary
      let summary = "Call completed";
      if (data.analysis?.call_successful) {
        summary = data.analysis.summary || "Call completed successfully";
      } else if (data.metadata?.summary) {
        summary = data.metadata.summary;
      } else if (messages.length > 0) {
        summary = `Call completed with ${messages.length} message exchanges`;
      }

      // Calculate duration
      let durationSeconds = 0;
      if (data.start_time && data.end_time) {
        const start = new Date(data.start_time).getTime();
        const end = new Date(data.end_time).getTime();
        durationSeconds = Math.floor((end - start) / 1000);
      } else if (data.duration) {
        durationSeconds = data.duration;
      }

      res.json({
        summary,
        messages,
        durationSeconds,
        startedAt: data.start_time || null,
        endedAt: data.end_time || null
      });

    } catch (error: any) {
      console.error('❌ Error fetching transcription:', error);
      res.status(500).json({ error: error.message || "Failed to fetch transcription" });
    }
  });

  return createServer(app);
}
