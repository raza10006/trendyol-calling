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

const COUNTRY_CODES = [
  { code: '+93', name: 'Afghanistan' },
  { code: '+355', name: 'Albania' },
  { code: '+213', name: 'Algeria' },
  { code: '+1', name: 'USA/Canada' },
  { code: '+376', name: 'Andorra' },
  { code: '+244', name: 'Angola' },
  { code: '+54', name: 'Argentina' },
  { code: '+374', name: 'Armenia' },
  { code: '+61', name: 'Australia' },
  { code: '+43', name: 'Austria' },
  { code: '+994', name: 'Azerbaijan' },
  { code: '+973', name: 'Bahrain' },
  { code: '+880', name: 'Bangladesh' },
  { code: '+375', name: 'Belarus' },
  { code: '+32', name: 'Belgium' },
  { code: '+501', name: 'Belize' },
  { code: '+229', name: 'Benin' },
  { code: '+975', name: 'Bhutan' },
  { code: '+591', name: 'Bolivia' },
  { code: '+387', name: 'Bosnia' },
  { code: '+267', name: 'Botswana' },
  { code: '+55', name: 'Brazil' },
  { code: '+673', name: 'Brunei' },
  { code: '+359', name: 'Bulgaria' },
  { code: '+226', name: 'Burkina Faso' },
  { code: '+257', name: 'Burundi' },
  { code: '+855', name: 'Cambodia' },
  { code: '+237', name: 'Cameroon' },
  { code: '+238', name: 'Cape Verde' },
  { code: '+236', name: 'Central African Rep' },
  { code: '+235', name: 'Chad' },
  { code: '+56', name: 'Chile' },
  { code: '+86', name: 'China' },
  { code: '+57', name: 'Colombia' },
  { code: '+269', name: 'Comoros' },
  { code: '+242', name: 'Congo' },
  { code: '+506', name: 'Costa Rica' },
  { code: '+385', name: 'Croatia' },
  { code: '+53', name: 'Cuba' },
  { code: '+357', name: 'Cyprus' },
  { code: '+420', name: 'Czech Republic' },
  { code: '+45', name: 'Denmark' },
  { code: '+253', name: 'Djibouti' },
  { code: '+593', name: 'Ecuador' },
  { code: '+20', name: 'Egypt' },
  { code: '+503', name: 'El Salvador' },
  { code: '+240', name: 'Equatorial Guinea' },
  { code: '+291', name: 'Eritrea' },
  { code: '+372', name: 'Estonia' },
  { code: '+251', name: 'Ethiopia' },
  { code: '+679', name: 'Fiji' },
  { code: '+358', name: 'Finland' },
  { code: '+33', name: 'France' },
  { code: '+241', name: 'Gabon' },
  { code: '+220', name: 'Gambia' },
  { code: '+995', name: 'Georgia' },
  { code: '+49', name: 'Germany' },
  { code: '+233', name: 'Ghana' },
  { code: '+30', name: 'Greece' },
  { code: '+502', name: 'Guatemala' },
  { code: '+224', name: 'Guinea' },
  { code: '+245', name: 'Guinea-Bissau' },
  { code: '+592', name: 'Guyana' },
  { code: '+509', name: 'Haiti' },
  { code: '+504', name: 'Honduras' },
  { code: '+852', name: 'Hong Kong' },
  { code: '+36', name: 'Hungary' },
  { code: '+354', name: 'Iceland' },
  { code: '+91', name: 'India' },
  { code: '+62', name: 'Indonesia' },
  { code: '+98', name: 'Iran' },
  { code: '+964', name: 'Iraq' },
  { code: '+353', name: 'Ireland' },
  { code: '+972', name: 'Israel' },
  { code: '+39', name: 'Italy' },
  { code: '+225', name: 'Ivory Coast' },
  { code: '+81', name: 'Japan' },
  { code: '+962', name: 'Jordan' },
  { code: '+7', name: 'Kazakhstan' },
  { code: '+254', name: 'Kenya' },
  { code: '+965', name: 'Kuwait' },
  { code: '+996', name: 'Kyrgyzstan' },
  { code: '+856', name: 'Laos' },
  { code: '+371', name: 'Latvia' },
  { code: '+961', name: 'Lebanon' },
  { code: '+266', name: 'Lesotho' },
  { code: '+231', name: 'Liberia' },
  { code: '+218', name: 'Libya' },
  { code: '+423', name: 'Liechtenstein' },
  { code: '+370', name: 'Lithuania' },
  { code: '+352', name: 'Luxembourg' },
  { code: '+853', name: 'Macau' },
  { code: '+389', name: 'Macedonia' },
  { code: '+261', name: 'Madagascar' },
  { code: '+265', name: 'Malawi' },
  { code: '+60', name: 'Malaysia' },
  { code: '+960', name: 'Maldives' },
  { code: '+223', name: 'Mali' },
  { code: '+356', name: 'Malta' },
  { code: '+222', name: 'Mauritania' },
  { code: '+230', name: 'Mauritius' },
  { code: '+52', name: 'Mexico' },
  { code: '+373', name: 'Moldova' },
  { code: '+377', name: 'Monaco' },
  { code: '+976', name: 'Mongolia' },
  { code: '+382', name: 'Montenegro' },
  { code: '+212', name: 'Morocco' },
  { code: '+258', name: 'Mozambique' },
  { code: '+95', name: 'Myanmar' },
  { code: '+264', name: 'Namibia' },
  { code: '+977', name: 'Nepal' },
  { code: '+31', name: 'Netherlands' },
  { code: '+64', name: 'New Zealand' },
  { code: '+505', name: 'Nicaragua' },
  { code: '+227', name: 'Niger' },
  { code: '+234', name: 'Nigeria' },
  { code: '+47', name: 'Norway' },
  { code: '+968', name: 'Oman' },
  { code: '+92', name: 'Pakistan' },
  { code: '+970', name: 'Palestine' },
  { code: '+507', name: 'Panama' },
  { code: '+675', name: 'Papua New Guinea' },
  { code: '+595', name: 'Paraguay' },
  { code: '+51', name: 'Peru' },
  { code: '+63', name: 'Philippines' },
  { code: '+48', name: 'Poland' },
  { code: '+351', name: 'Portugal' },
  { code: '+974', name: 'Qatar' },
  { code: '+40', name: 'Romania' },
  { code: '+7', name: 'Russia' },
  { code: '+250', name: 'Rwanda' },
  { code: '+966', name: 'Saudi Arabia' },
  { code: '+221', name: 'Senegal' },
  { code: '+381', name: 'Serbia' },
  { code: '+248', name: 'Seychelles' },
  { code: '+232', name: 'Sierra Leone' },
  { code: '+65', name: 'Singapore' },
  { code: '+421', name: 'Slovakia' },
  { code: '+386', name: 'Slovenia' },
  { code: '+252', name: 'Somalia' },
  { code: '+27', name: 'South Africa' },
  { code: '+82', name: 'South Korea' },
  { code: '+211', name: 'South Sudan' },
  { code: '+34', name: 'Spain' },
  { code: '+94', name: 'Sri Lanka' },
  { code: '+249', name: 'Sudan' },
  { code: '+597', name: 'Suriname' },
  { code: '+268', name: 'Swaziland' },
  { code: '+46', name: 'Sweden' },
  { code: '+41', name: 'Switzerland' },
  { code: '+963', name: 'Syria' },
  { code: '+886', name: 'Taiwan' },
  { code: '+992', name: 'Tajikistan' },
  { code: '+255', name: 'Tanzania' },
  { code: '+66', name: 'Thailand' },
  { code: '+228', name: 'Togo' },
  { code: '+216', name: 'Tunisia' },
  { code: '+90', name: 'Turkey' },
  { code: '+993', name: 'Turkmenistan' },
  { code: '+256', name: 'Uganda' },
  { code: '+380', name: 'Ukraine' },
  { code: '+971', name: 'UAE' },
  { code: '+44', name: 'United Kingdom' },
  { code: '+598', name: 'Uruguay' },
  { code: '+998', name: 'Uzbekistan' },
  { code: '+58', name: 'Venezuela' },
  { code: '+84', name: 'Vietnam' },
  { code: '+967', name: 'Yemen' },
  { code: '+260', name: 'Zambia' },
  { code: '+263', name: 'Zimbabwe' },
];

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
        
        // Extract error message from nested error object
        let errorMessage = "Failed to initiate call";
        if (data.error) {
          if (typeof data.error === "string") {
            errorMessage = data.error;
          } else if (data.error.detail) {
            if (typeof data.error.detail === "string") {
              errorMessage = data.error.detail;
            } else if (data.error.detail.message) {
              errorMessage = data.error.detail.message;
            } else {
              errorMessage = JSON.stringify(data.error.detail);
            }
          } else if (data.error.message) {
            errorMessage = data.error.message;
          } else {
            errorMessage = JSON.stringify(data.error);
          }
        }
        
        toast({
          title: "Error",
          description: errorMessage,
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
                <div className="w-40">
                  <Label htmlFor="country-code">Country Code</Label>
                  <Select value={countryCode} onValueChange={setCountryCode}>
                    <SelectTrigger id="country-code" data-testid="select-country-code">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      {COUNTRY_CODES.map((country, index) => (
                        <SelectItem key={`${country.code}-${index}`} value={country.code}>
                          {country.code} ({country.name})
                        </SelectItem>
                      ))}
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
