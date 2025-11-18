import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Phone, Loader2 } from 'lucide-react';
import logoUrl from '@assets/image_1763486305652.png';

type CallStatus = 'idle' | 'dialing' | 'ringing' | 'in_progress' | 'completed' | 'no_answer' | 'error';

interface TranscriptMessage {
  role: 'agent' | 'user';
  text: string;
}

interface Transcription {
  summary: string;
  messages: TranscriptMessage[];
  durationSeconds: number;
  startedAt: string | null;
  endedAt: string | null;
}

export default function MashreqOutboundPage() {
  const [countryCode, setCountryCode] = useState('+971');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [callStatus, setCallStatus] = useState<CallStatus>('idle');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [transcription, setTranscription] = useState<Transcription | null>(null);
  const [isInitiating, setIsInitiating] = useState(false);
  const { toast } = useToast();

  // Poll for call status
  useEffect(() => {
    if (!conversationId) {
      return;
    }

    // Don't poll if we're already in a terminal state
    if (callStatus === 'completed' || callStatus === 'no_answer' || callStatus === 'error') {
      return;
    }

    const interval = setInterval(async () => {
      try {
        const response = await fetch(`/api/call-status/${conversationId}`);
        if (response.ok) {
          const data = await response.json();
          const newStatus = data.status as CallStatus;
          setCallStatus(newStatus);

          // If call reached a terminal state, fetch transcription
          if (newStatus === 'completed') {
            fetchTranscription(conversationId);
          }
        }
      } catch (error) {
        console.error('Error polling call status:', error);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [conversationId, callStatus]);

  const fetchTranscription = async (convId: string) => {
    try {
      const response = await fetch(`/api/transcription/${convId}`);
      if (response.ok) {
        const data = await response.json();
        setTranscription(data);
      }
    } catch (error) {
      console.error('Error fetching transcription:', error);
    }
  };

  const handleReceiveCall = async () => {
    if (!phoneNumber.trim()) {
      toast({
        title: "Error",
        description: "Please enter a phone number",
        variant: "destructive"
      });
      return;
    }

    setIsInitiating(true);
    setCallStatus('dialing');
    setConversationId(null);
    setTranscription(null);

    try {
      const response = await fetch('/api/outbound-call', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          countryCode,
          phoneNumber: phoneNumber.trim()
        })
      });

      const data = await response.json();

      if (data.success) {
        setConversationId(data.conversationId);
        toast({
          title: "Call Initiated",
          description: "Your call is being placed...",
        });
      } else {
        setCallStatus('error');
        toast({
          title: "Error",
          description: data.error || "Failed to initiate call",
          variant: "destructive"
        });
      }
    } catch (error: any) {
      setCallStatus('error');
      toast({
        title: "Error",
        description: error.message || "Failed to initiate call",
        variant: "destructive"
      });
    } finally {
      setIsInitiating(false);
    }
  };

  const getStatusColor = (status: CallStatus) => {
    switch (status) {
      case 'idle': return 'bg-gray-500';
      case 'dialing': return 'bg-blue-500';
      case 'ringing': return 'bg-blue-600';
      case 'in_progress': return 'bg-blue-700';
      case 'completed': return 'bg-green-500';
      case 'no_answer': return 'bg-amber-500';
      case 'error': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusLabel = (status: CallStatus) => {
    switch (status) {
      case 'idle': return 'Idle';
      case 'dialing': return 'Dialing';
      case 'ringing': return 'Ringing';
      case 'in_progress': return 'In Progress';
      case 'completed': return 'Completed';
      case 'no_answer': return 'No Answer';
      case 'error': return 'Error';
      default: return status;
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins} min ${secs} sec`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FFF8F0] to-[#FFE8D6] flex items-center justify-center p-4">
      <div className="w-full max-w-2xl space-y-6">
        {/* Main Call Card */}
        <Card className="shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between mb-4">
              <img src={logoUrl} alt="Mashreq NEO" className="h-12" />
            </div>
            <CardTitle className="text-2xl font-bold text-gray-900">
              Mashreq Dubai AI Outbound Caller
            </CardTitle>
            <CardDescription className="text-base mt-2">
              Enter a phone number to receive a call from Mashreq Dubai.
            </CardDescription>
            <CardDescription className="text-base text-right" dir="rtl">
              أدخل رقم هاتفك لاستقبال مكالمة من بنك المشرق
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Phone Input */}
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="w-32">
                  <Label htmlFor="country-code">Country Code</Label>
                  <Select value={countryCode} onValueChange={setCountryCode}>
                    <SelectTrigger id="country-code" data-testid="select-country-code">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="+971">+971 (UAE)</SelectItem>
                      <SelectItem value="+1">+1 (US/CA)</SelectItem>
                      <SelectItem value="+44">+44 (UK)</SelectItem>
                      <SelectItem value="+91">+91 (India)</SelectItem>
                      <SelectItem value="+966">+966 (Saudi)</SelectItem>
                      <SelectItem value="+20">+20 (Egypt)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex-1">
                  <Label htmlFor="phone-number">Phone Number</Label>
                  <Input
                    id="phone-number"
                    type="tel"
                    placeholder="501234567"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    data-testid="input-phone-number"
                  />
                </div>
              </div>
            </div>

            {/* Call Button */}
            <Button
              onClick={handleReceiveCall}
              disabled={isInitiating || (callStatus !== 'idle' && callStatus !== 'completed' && callStatus !== 'error' && callStatus !== 'no_answer')}
              className="w-full bg-[#FF6B35] hover:bg-[#FF5722] text-white font-semibold py-6 text-lg rounded-lg"
              data-testid="button-receive-call"
            >
              {isInitiating ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Initiating Call...
                </>
              ) : (
                <>
                  <Phone className="mr-2 h-5 w-5" />
                  Receive Call
                </>
              )}
            </Button>

            {/* Status Panel */}
            {callStatus !== 'idle' && (
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <span className="text-sm font-medium text-gray-700">Call Status:</span>
                <Badge className={`${getStatusColor(callStatus)} text-white`} data-testid="badge-call-status">
                  {getStatusLabel(callStatus)}
                </Badge>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Transcription Card */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl">Call Transcription & Summary</CardTitle>
            <CardDescription>
              View transcription and summary of the call once completed
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!transcription ? (
              <div className="text-center py-8 text-gray-500">
                <Phone className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p>No completed call yet. Place a call and the transcription will appear here after it ends.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Summary */}
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                  <h3 className="font-semibold text-blue-900 mb-2">Call Summary</h3>
                  <p className="text-blue-800" data-testid="text-summary">{transcription.summary}</p>
                  {transcription.durationSeconds > 0 && (
                    <p className="text-sm text-blue-600 mt-2">
                      Duration: {formatDuration(transcription.durationSeconds)}
                    </p>
                  )}
                </div>

                {/* Transcript */}
                {transcription.messages.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-3">Conversation Transcript</h3>
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {transcription.messages.map((msg, idx) => (
                        <div
                          key={idx}
                          className={`flex ${msg.role === 'agent' ? 'justify-start' : 'justify-end'}`}
                        >
                          <div
                            className={`max-w-[80%] rounded-lg p-3 ${
                              msg.role === 'agent'
                                ? 'bg-gray-100 text-gray-900'
                                : 'bg-[#FF6B35] text-white'
                            }`}
                            data-testid={`message-${msg.role}-${idx}`}
                          >
                            <div className="text-xs font-semibold mb-1 opacity-75">
                              {msg.role === 'agent' ? 'Mashreq Agent' : 'Customer'}
                            </div>
                            <div className="text-sm">{msg.text}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
