import { useState, useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/api';
import { Phone, MessageSquare, FileText, Clock, DollarSign, CheckCircle2, XCircle, TrendingUp, Users, Shield, Zap, CircleDot, History } from 'lucide-react';
import mashreqLogo from '@assets/image_1763679997712.png';

// Call History localStorage helpers
interface CallHistoryItem {
  conversationId: string;
  phoneNumber: string;
  contactName?: string;
  timestamp: string;
  summary?: string;
}

const CALL_HISTORY_KEY = 'mashreq_call_history';

function getCallHistory(): CallHistoryItem[] {
  try {
    const stored = localStorage.getItem(CALL_HISTORY_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveToCallHistory(item: CallHistoryItem) {
  try {
    const history = getCallHistory();
    const updated = [item, ...history].slice(0, 50); // Keep last 50 calls
    localStorage.setItem(CALL_HISTORY_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error('Failed to save call history:', error);
  }
}

export default function LeadsPage() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [contactName, setContactName] = useState('');
  const [aiInstructions, setAiInstructions] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [callHistory, setCallHistory] = useState<CallHistoryItem[]>([]);
  const [viewingHistoryId, setViewingHistoryId] = useState<string | null>(null);
  const [activeCallMetadata, setActiveCallMetadata] = useState<{ name?: string; phone: string } | null>(null);
  const { toast } = useToast();

  // Instant call mutation
  const instantCallMutation = useMutation({
    mutationFn: () => api.instantCall(phoneNumber, contactName || undefined, aiInstructions || undefined),
    onSuccess: (data: any) => {
      toast({
        title: 'Call initiated!',
        description: `AI agent is now calling ${data.phone}`,
      });
      
      // Save conversation ID and metadata for fetching transcript later
      if (data.conversationId) {
        setConversationId(data.conversationId);
        setActiveCallMetadata({
          name: contactName || undefined,
          phone: data.phone || phoneNumber
        });
      }
      
      // Reset form after successful call
      setPhoneNumber('');
      setContactName('');
      setAiInstructions('');
    },
    onError: (error: any) => {
      toast({
        variant: 'destructive',
        title: 'Call failed',
        description: error.message || 'Failed to initiate call',
      });
    }
  });

  // Load call history on mount
  useEffect(() => {
    setCallHistory(getCallHistory());
  }, []);

  // Fetch conversation details
  const { data: conversationData, refetch: refetchConversation } = useQuery({
    queryKey: ['/api/calls/conversation', conversationId],
    queryFn: async () => {
      const response = await fetch(`/api/calls/conversation/${conversationId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch conversation');
      }
      return response.json();
    },
    enabled: !!conversationId,
    refetchInterval: (query) => {
      // Keep polling every 5 seconds until we have the transcript summary
      const data = query.state.data as any;
      if (!data?.analysis?.transcript_summary) {
        return 5000;
      }
      return false;
    },
  }) as { data: any; refetch: any };

  // Save to history when call completes
  useEffect(() => {
    if (conversationData?.analysis?.transcript_summary && conversationId && activeCallMetadata) {
      // Check if already saved to prevent duplicates
      const existing = getCallHistory();
      const alreadySaved = existing.some(item => item.conversationId === conversationId);
      
      if (!alreadySaved) {
        const historyItem: CallHistoryItem = {
          conversationId,
          phoneNumber: activeCallMetadata.phone,
          contactName: activeCallMetadata.name,
          timestamp: new Date().toISOString(),
          summary: conversationData.analysis.transcript_summary,
        };
        saveToCallHistory(historyItem);
        setCallHistory(getCallHistory());
        
        // Clear metadata after saving
        setActiveCallMetadata(null);
      }
    }
  }, [conversationData, conversationId, activeCallMetadata]);

  // Fetch conversation details for viewing history
  const { data: historyConversationData } = useQuery({
    queryKey: ['/api/calls/conversation', viewingHistoryId],
    queryFn: async () => {
      const response = await fetch(`/api/calls/conversation/${viewingHistoryId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch conversation');
      }
      return response.json();
    },
    enabled: !!viewingHistoryId,
  }) as { data: any };

  const handleInstantCall = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!phoneNumber.trim()) {
      toast({
        variant: 'destructive',
        title: 'Phone number required',
        description: 'Please enter a phone number to call',
      });
      return;
    }

    instantCallMutation.mutate();
  };


  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b border-gray-200">
        <div className="px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={mashreqLogo} alt="Mashreq Bank" className="h-20" />
            <div className="border-l border-gray-300 pl-3">
              <h1 className="text-sm font-semibold text-gray-900">Outbound Calling</h1>
              <p className="text-xs text-gray-500">AI-POWERED SUPPORT</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <CircleDot className="h-3 w-3 text-green-500" />
            <span className="text-sm text-gray-600">Ready</span>
          </div>
        </div>
      </header>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[calc(100vh-73px)]">
        {/* Left Panel - Branding & Features */}
        <div className="p-8 lg:p-12 bg-gradient-to-br from-gray-50 to-white border-r border-gray-200">
          <div className="max-w-xl">
            {/* AI Call Center Badge */}
            <div className="inline-flex items-center gap-2 bg-orange-50 border border-orange-200 rounded-full px-4 py-2 mb-8">
              <Phone className="h-4 w-4 text-orange-600" />
              <span className="text-sm font-semibold text-orange-900">AI Call Center</span>
            </div>

            {/* Main Heading */}
            <h1 className="text-4xl lg:text-5xl font-bold text-gray-900 mb-10 leading-tight">
              Your <span className="text-orange-600">AI Sales Caller</span> for<br />Upselling & Cross-Selling
            </h1>

            {/* Feature Cards */}
            <div className="grid grid-cols-3 gap-4 mb-12">
              <div className="bg-white border border-gray-200 rounded-xl p-4">
                <div className="bg-orange-50 rounded-lg w-10 h-10 flex items-center justify-center mb-3">
                  <Phone className="h-5 w-5 text-orange-600" />
                </div>
                <h3 className="text-sm font-semibold text-gray-900 mb-1">High-Volume Calling</h3>
                <p className="text-xs text-gray-500">Reach thousands of customers simultaneously with automated AI dialing.</p>
              </div>
              
              <div className="bg-white border border-gray-200 rounded-xl p-4">
                <div className="bg-orange-50 rounded-lg w-10 h-10 flex items-center justify-center mb-3">
                  <TrendingUp className="h-5 w-5 text-orange-600" />
                </div>
                <h3 className="text-sm font-semibold text-gray-900 mb-1">Personalized Offers</h3>
                <p className="text-xs text-gray-500">The AI tailors upselling & cross-selling recommendations for every customer.</p>
              </div>
              
              <div className="bg-white border border-gray-200 rounded-xl p-4">
                <div className="bg-orange-50 rounded-lg w-10 h-10 flex items-center justify-center mb-3">
                  <FileText className="h-5 w-5 text-orange-600" />
                </div>
                <h3 className="text-sm font-semibold text-gray-900 mb-1">Instant Insights</h3>
                <p className="text-xs text-gray-500">Get real-time transcripts, summaries, and conversion indicators.</p>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex flex-wrap gap-2">
              <button className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors" data-testid="nav-outbound-calls">
                Outbound Calls
              </button>
              <button className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors" data-testid="nav-sales-offers">
                Sales Offers
              </button>
              <button className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors" data-testid="nav-transcripts">
                Transcripts
              </button>
              <button className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors" data-testid="nav-campaign-analytics">
                Campaign Analytics
              </button>
            </div>
          </div>
        </div>

        {/* Right Panel - Call Interface */}
        <div className="p-8 lg:p-12 bg-white overflow-y-auto">
          <div className="max-w-xl mx-auto space-y-6">
            {/* Calling Card */}
            <Card className="border-2 border-gray-200 shadow-sm">
          <CardContent className="p-8">
            <form onSubmit={handleInstantCall} className="space-y-6">
              <div className="text-center mb-6">
                <div className="mx-auto w-16 h-16 bg-gradient-to-br from-orange-500 to-orange-600 rounded-full flex items-center justify-center mb-4 shadow-lg">
                  <Phone className="h-8 w-8 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Initiate Customer Call</h2>
                <p className="text-gray-600">
                  Enter customer details to start an AI-powered outreach call
                </p>
              </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="phone-input" className="block text-sm font-semibold text-gray-700 mb-2">
                  Customer Phone Number *
                </label>
                <Input
                  id="phone-input"
                  type="tel"
                  placeholder="+971 50 123 4567"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="h-14 text-lg border-orange-200 focus:border-orange-500 focus:ring-orange-500"
                  data-testid="input-phone-number"
                  disabled={instantCallMutation.isPending}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Enter UAE number with country code (+971) or international format
                </p>
              </div>

              <div>
                <label htmlFor="name-input" className="block text-sm font-semibold text-gray-700 mb-2">
                  Customer Name (Optional)
                </label>
                <Input
                  id="name-input"
                  type="text"
                  placeholder="Ahmed Al Maktoum"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="h-12 border-orange-200 focus:border-orange-500 focus:ring-orange-500"
                  data-testid="input-contact-name"
                  disabled={instantCallMutation.isPending}
                />
              </div>

              <div>
                <label htmlFor="ai-instructions" className="block text-sm font-semibold text-gray-700 mb-2">
                  Campaign Instructions (Optional)
                </label>
                <Textarea
                  id="ai-instructions"
                  placeholder="Example: Promote Mashreq Platinum Plus Credit Card with 10X rewards..."
                  value={aiInstructions}
                  onChange={(e) => setAiInstructions(e.target.value)}
                  className="h-24 resize-none border-orange-200 focus:border-orange-500 focus:ring-orange-500"
                  data-testid="input-ai-instructions"
                  disabled={instantCallMutation.isPending}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Specify the product/service to promote and key talking points
                </p>
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 shadow-lg hover:shadow-xl transition-all"
                disabled={instantCallMutation.isPending || !phoneNumber.trim()}
                data-testid="button-start-call"
              >
                <Phone className="h-5 w-5 mr-2" />
                {instantCallMutation.isPending ? 'Initiating Call...' : 'Start Customer Call'}
              </Button>
            </div>

              <div className="bg-gradient-to-r from-orange-50 to-orange-100/50 border border-orange-200 rounded-xl p-5 mt-6">
                <div className="text-sm text-gray-700 space-y-2">
                  <p className="font-semibold text-orange-900 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    Platform Benefits:
                  </p>
                  <ul className="space-y-1 ml-6">
                    <li>• Instant AI-powered customer engagement</li>
                    <li>• Personalized banking product recommendations</li>
                    <li>• Real-time conversation analytics and insights</li>
                    <li>• Automated upselling and cross-selling opportunities</li>
                  </ul>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Current Call Results Section - Always Visible */}
        <Card className="border-2 border-orange-100 shadow-lg">
          <CardHeader className="border-b border-orange-100 bg-gradient-to-r from-orange-50 to-white">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <FileText className="h-5 w-5 text-orange-600" />
                Call Results
              </CardTitle>
              {conversationId && conversationData?.analysis?.call_successful !== undefined && (
                <Badge variant={conversationData.analysis.call_successful === 'success' ? 'default' : 'destructive'} className={`text-sm ${conversationData.analysis.call_successful === 'success' ? 'bg-green-100 text-green-800 hover:bg-green-100' : ''}`}>
                  {conversationData.analysis.call_successful === 'success' ? (
                    <><CheckCircle2 className="h-4 w-4 mr-1" /> Successful</>
                  ) : (
                    <><XCircle className="h-4 w-4 mr-1" /> Failed</>
                  )}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-6">
            {!conversationId ? (
              <div className="text-center py-12">
                <Phone className="h-16 w-16 text-gray-200 mx-auto mb-4" />
                <p className="text-gray-500 text-sm">No active call. Results will appear here after you start a call.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Call Summary Section */}
                <div>
                  <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <FileText className="h-4 w-4 text-orange-600" />
                    Call Summary
                  </h3>
                  {conversationData?.analysis?.transcript_summary ? (
                    <div className="bg-gradient-to-br from-orange-50 to-orange-100/30 border border-orange-200 rounded-lg p-5">
                      <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                        {conversationData.analysis.transcript_summary}
                      </p>
                    </div>
                  ) : (
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-8 text-center">
                      <div className="animate-pulse">
                        <div className="h-4 bg-gray-200 rounded w-3/4 mx-auto mb-3"></div>
                        <div className="h-4 bg-gray-200 rounded w-1/2 mx-auto"></div>
                      </div>
                      <p className="text-sm text-gray-500 mt-4">Generating call summary...</p>
                    </div>
                  )}
                </div>

                {/* Call Transcription Section */}
                <div>
                  <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-orange-600" />
                    Full Transcription
                  </h3>
                  {conversationData?.transcript && Array.isArray(conversationData.transcript) && conversationData.transcript.length > 0 ? (
                    <div className="space-y-3 max-h-[500px] overflow-y-auto bg-white border border-gray-200 rounded-lg p-4">
                      {conversationData.transcript.map((message: any, index: number) => (
                        <div key={index} className={`flex ${message.role === 'agent' ? 'justify-start' : 'justify-end'}`}>
                          <div className={`max-w-[85%] ${message.role === 'agent' ? 'bg-orange-50 border border-orange-200' : 'bg-blue-50 border border-blue-200'} rounded-lg p-3 shadow-sm`}>
                            <div className="flex items-center gap-2 mb-1">
                              <div className={`w-2 h-2 rounded-full ${message.role === 'agent' ? 'bg-orange-500' : 'bg-blue-500'}`} />
                              <p className="text-xs font-semibold text-gray-700">
                                {message.role === 'agent' ? 'Mashreq AI Agent' : 'Customer'}
                              </p>
                              {message.time_in_call_secs !== undefined && (
                                <p className="text-xs text-gray-400 ml-auto">
                                  {Math.floor(message.time_in_call_secs / 60)}:{String(Math.floor(message.time_in_call_secs % 60)).padStart(2, '0')}
                                </p>
                              )}
                            </div>
                            <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                              {message.message || message.text}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-8 text-center">
                      <div className="animate-pulse">
                        <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                        <p className="text-sm text-gray-500">
                          {conversationData?.status === 'ongoing' || conversationData?.status === 'in_progress'
                            ? 'Call in progress... Transcription will appear here.'
                            : 'Fetching transcription...'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Previous implementation for backwards compatibility */}
        {conversationId && false && (
          <Card className="border-2 border-orange-100 shadow-lg">
            <CardHeader className="border-b border-orange-100 bg-gradient-to-r from-orange-50 to-white">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl font-bold text-gray-900">
                  Call Analytics & Insights
                </CardTitle>
                {conversationData?.analysis?.call_successful !== undefined && (
                  <Badge variant={conversationData.analysis.call_successful === 'success' ? 'default' : 'destructive'} className={`text-sm ${conversationData.analysis.call_successful === 'success' ? 'bg-green-100 text-green-800 hover:bg-green-100' : ''}`}>
                    {conversationData.analysis.call_successful === 'success' ? (
                      <><CheckCircle2 className="h-4 w-4 mr-1" /> Successful</>
                    ) : (
                      <><XCircle className="h-4 w-4 mr-1" /> Failed</>
                    )}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Tabs defaultValue="overview" className="w-full">
                <TabsList className="w-full justify-start border-b rounded-none bg-orange-50/50 p-0">
                  <TabsTrigger value="overview" className="rounded-none border-b-2 border-transparent data-[state=active]:border-orange-500 data-[state=active]:bg-transparent data-[state=active]:text-orange-600 font-semibold" data-testid="tab-overview">
                    Overview
                  </TabsTrigger>
                  <TabsTrigger value="transcription" className="rounded-none border-b-2 border-transparent data-[state=active]:border-orange-500 data-[state=active]:bg-transparent data-[state=active]:text-orange-600 font-semibold" data-testid="tab-transcription">
                    Transcription
                  </TabsTrigger>
                </TabsList>

                {/* Overview Tab */}
                <TabsContent value="overview" className="p-6 space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Main Content */}
                    <div className="lg:col-span-2 space-y-4">
                      {/* Summary Section */}
                      {conversationData.analysis?.transcript_summary ? (
                        <div>
                          <h3 className="text-sm font-semibold text-gray-700 mb-3">Call Summary</h3>
                          <div className="bg-gradient-to-br from-orange-50 to-orange-100/30 border border-orange-200 rounded-lg p-4">
                            <p className="text-sm text-gray-800 leading-relaxed">
                              {conversationData.analysis.transcript_summary}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-12">
                          <div className="animate-pulse">
                            <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                            <p className="text-sm text-gray-500">Generating summary...</p>
                          </div>
                        </div>
                      )}

                      {/* Call Status */}
                      <div>
                        <h3 className="text-sm font-semibold text-gray-700 mb-3">Outcome Status</h3>
                        <div className="flex items-center gap-2">
                          {conversationData.analysis?.call_successful === 'success' ? (
                            <Badge variant="default" className="bg-green-100 text-green-800 hover:bg-green-100 border border-green-200">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              Successful Engagement
                            </Badge>
                          ) : conversationData.analysis?.call_successful ? (
                            <Badge variant="destructive">
                              <XCircle className="h-3 w-3 mr-1" />
                              Unsuccessful
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="bg-orange-100 text-orange-800">
                              <Clock className="h-3 w-3 mr-1" />
                              Processing...
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Metadata Sidebar */}
                    <div className="bg-gradient-to-br from-orange-50 to-orange-100/20 border border-orange-200 rounded-lg p-4 space-y-4 h-fit">
                      <h3 className="text-sm font-semibold text-orange-900">Call Metadata</h3>
                      
                      <div className="space-y-3">
                        {/* Date */}
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Date</p>
                          <p className="text-sm font-medium text-gray-900">
                            {conversationData?.metadata?.start_time_unix_secs 
                              ? new Date(conversationData.metadata.start_time_unix_secs * 1000).toLocaleString()
                              : 'N/A'}
                          </p>
                        </div>

                        {/* Duration */}
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Connection duration</p>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4 text-gray-400" />
                            <p className="text-sm font-medium text-gray-900">
                              {conversationData?.metadata?.duration_secs 
                                ? `${Math.floor(conversationData.metadata.duration_secs / 60)}:${String(conversationData.metadata.duration_secs % 60).padStart(2, '0')}`
                                : 'N/A'}
                            </p>
                          </div>
                        </div>

                        {/* Credits */}
                        {conversationData?.cost !== undefined && (
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Credits (call)</p>
                            <div className="flex items-center gap-1">
                              <DollarSign className="h-4 w-4 text-gray-400" />
                              <p className="text-sm font-medium text-gray-900">
                                {conversationData.cost}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* Transcription Tab */}
                <TabsContent value="transcription" className="p-6">
                  {conversationData?.transcript && Array.isArray(conversationData.transcript) && conversationData.transcript.length > 0 ? (
                    <div className="space-y-4 max-h-[600px] overflow-y-auto">
                      {conversationData.transcript.map((message: any, index: number) => (
                        <div key={index} className={`flex ${message.role === 'agent' ? 'justify-start' : 'justify-end'}`}>
                          <div className={`max-w-[80%] ${message.role === 'agent' ? 'bg-white border border-orange-200' : 'bg-gradient-to-br from-orange-50 to-orange-100/50 border border-orange-300'} rounded-lg p-4 shadow-sm`}>
                            <div className="flex items-center gap-2 mb-2">
                              <div className={`w-2 h-2 rounded-full ${message.role === 'agent' ? 'bg-orange-500' : 'bg-blue-500'}`} />
                              <p className="text-xs font-semibold text-gray-700">
                                {message.role === 'agent' ? 'Mashreq AI Agent' : 'Customer'}
                              </p>
                            </div>
                            <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                              {message.message || message.text}
                            </p>
                            {message.time_in_call_secs !== undefined && (
                              <p className="text-xs text-gray-400 mt-2">
                                {Math.floor(message.time_in_call_secs / 60)}:{String(Math.floor(message.time_in_call_secs % 60)).padStart(2, '0')}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <div className="animate-pulse">
                        <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                        <p className="text-sm text-gray-500">
                          {conversationData?.status === 'ongoing' || conversationData?.status === 'in_progress'
                            ? 'Call in progress...'
                            : 'Loading transcription...'}
                        </p>
                      </div>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}

        {/* Call History Section */}
        {callHistory.length > 0 && (
          <Card className="border-2 border-gray-200 shadow-sm">
            <CardHeader className="border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white">
              <div className="flex items-center gap-2">
                <History className="h-5 w-5 text-orange-600" />
                <CardTitle className="text-lg font-bold text-gray-900">Call History</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-3">
                {callHistory.map((call, index) => (
                  <div 
                    key={call.conversationId}
                    className="border border-gray-200 rounded-lg p-4 hover:border-orange-300 hover:bg-orange-50/30 transition-all cursor-pointer"
                    onClick={() => setViewingHistoryId(call.conversationId)}
                    data-testid={`history-call-${index}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-orange-600" />
                        <p className="text-sm font-semibold text-gray-900">{call.phoneNumber}</p>
                        {call.contactName && (
                          <span className="text-xs text-gray-500">({call.contactName})</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400">
                        {new Date(call.timestamp).toLocaleDateString()} {new Date(call.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                    {call.summary && (
                      <p className="text-sm text-gray-600 line-clamp-2">{call.summary}</p>
                    )}
                    <p className="text-xs text-orange-600 mt-2">Click to view transcript →</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Viewing History Conversation */}
        {viewingHistoryId && historyConversationData && (
          <Card className="border-2 border-blue-100 shadow-lg">
            <CardHeader className="border-b border-blue-100 bg-gradient-to-r from-blue-50 to-white">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl font-bold text-gray-900">
                  Historical Call Details
                </CardTitle>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setViewingHistoryId(null)}
                  data-testid="button-close-history"
                >
                  Close
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Tabs defaultValue="overview" className="w-full">
                <TabsList className="w-full justify-start border-b rounded-none bg-blue-50/50 p-0">
                  <TabsTrigger value="overview" className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-500 data-[state=active]:bg-transparent data-[state=active]:text-blue-600 font-semibold" data-testid="tab-history-overview">
                    Overview
                  </TabsTrigger>
                  <TabsTrigger value="transcription" className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-500 data-[state=active]:bg-transparent data-[state=active]:text-blue-600 font-semibold" data-testid="tab-history-transcription">
                    Transcription
                  </TabsTrigger>
                </TabsList>

                {/* Overview Tab */}
                <TabsContent value="overview" className="p-6 space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Main Content */}
                    <div className="lg:col-span-2 space-y-4">
                      {/* Summary Section */}
                      {historyConversationData.analysis?.transcript_summary && (
                        <div>
                          <h3 className="text-sm font-semibold text-gray-700 mb-3">Call Summary</h3>
                          <div className="bg-gradient-to-br from-blue-50 to-blue-100/30 border border-blue-200 rounded-lg p-4">
                            <p className="text-sm text-gray-800 leading-relaxed">
                              {historyConversationData.analysis.transcript_summary}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Call Status */}
                      <div>
                        <h3 className="text-sm font-semibold text-gray-700 mb-3">Outcome Status</h3>
                        <div className="flex items-center gap-2">
                          {historyConversationData.analysis?.call_successful === 'success' ? (
                            <Badge variant="default" className="bg-green-100 text-green-800 hover:bg-green-100 border border-green-200">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              Successful Engagement
                            </Badge>
                          ) : historyConversationData.analysis?.call_successful ? (
                            <Badge variant="destructive">
                              <XCircle className="h-3 w-3 mr-1" />
                              Unsuccessful
                            </Badge>
                          ) : (
                            <Badge variant="secondary">
                              No Status Available
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Metadata Sidebar */}
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100/20 border border-blue-200 rounded-lg p-4 space-y-4 h-fit">
                      <h3 className="text-sm font-semibold text-blue-900">Call Metadata</h3>
                      
                      <div className="space-y-3">
                        {/* Date */}
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Date</p>
                          <p className="text-sm font-medium text-gray-900">
                            {historyConversationData.metadata?.start_time_unix_secs 
                              ? new Date(historyConversationData.metadata.start_time_unix_secs * 1000).toLocaleString()
                              : 'N/A'}
                          </p>
                        </div>

                        {/* Duration */}
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Connection duration</p>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4 text-gray-400" />
                            <p className="text-sm font-medium text-gray-900">
                              {historyConversationData.metadata?.duration_secs 
                                ? `${Math.floor(historyConversationData.metadata.duration_secs / 60)}:${String(historyConversationData.metadata.duration_secs % 60).padStart(2, '0')}`
                                : 'N/A'}
                            </p>
                          </div>
                        </div>

                        {/* Credits */}
                        {historyConversationData.cost !== undefined && (
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Credits (call)</p>
                            <div className="flex items-center gap-1">
                              <DollarSign className="h-4 w-4 text-gray-400" />
                              <p className="text-sm font-medium text-gray-900">
                                {historyConversationData.cost}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* Transcription Tab */}
                <TabsContent value="transcription" className="p-6">
                  {historyConversationData.transcript && Array.isArray(historyConversationData.transcript) && historyConversationData.transcript.length > 0 ? (
                    <div className="space-y-4 max-h-[600px] overflow-y-auto">
                      {historyConversationData.transcript.map((message: any, index: number) => (
                        <div key={index} className={`flex ${message.role === 'agent' ? 'justify-start' : 'justify-end'}`}>
                          <div className={`max-w-[80%] ${message.role === 'agent' ? 'bg-white border border-blue-200' : 'bg-gradient-to-br from-blue-50 to-blue-100/50 border border-blue-300'} rounded-lg p-4 shadow-sm`}>
                            <div className="flex items-center gap-2 mb-2">
                              <div className={`w-2 h-2 rounded-full ${message.role === 'agent' ? 'bg-blue-500' : 'bg-green-500'}`} />
                              <p className="text-xs font-semibold text-gray-700">
                                {message.role === 'agent' ? 'Mashreq AI Agent' : 'Customer'}
                              </p>
                            </div>
                            <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                              {message.message || message.text}
                            </p>
                            {message.time_in_call_secs !== undefined && (
                              <p className="text-xs text-gray-400 mt-2">
                                {Math.floor(message.time_in_call_secs / 60)}:{String(Math.floor(message.time_in_call_secs % 60)).padStart(2, '0')}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-sm text-gray-500">No transcript available</p>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}
          </div>
        </div>
      </div>
    </div>
  );
}