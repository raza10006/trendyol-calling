import { useState, useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/api';
import { Phone, MessageSquare, FileText, Clock, DollarSign, CheckCircle2, XCircle, TrendingUp, Users, Shield, Zap, CircleDot, ArrowRight, Calendar, Play, ChevronRight } from 'lucide-react';
import aiNextLogo from '@assets/image_1765292448041.png';

interface Conversation {
  conversation_id: string;
  agent_id: string;
  status: string;
  start_time_unix_secs: number;
  call_duration_secs?: number;
  message_count?: number;
  analysis?: {
    transcript_summary?: string;
    call_successful?: string;
  };
}

interface ConversationDetail {
  conversation_id: string;
  status: string;
  transcript?: Array<{
    role: string;
    message?: string;
    text?: string;
    time_in_call_secs?: number;
  }>;
  analysis?: {
    transcript_summary?: string;
    call_successful?: string;
  };
  metadata?: {
    start_time_unix_secs?: number;
    duration_secs?: number;
  };
  cost?: number;
}

export default function LeadsPage() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [contactName, setContactName] = useState('');
  const [aiInstructions, setAiInstructions] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const { toast } = useToast();

  // Instant call mutation
  const instantCallMutation = useMutation({
    mutationFn: () => api.instantCall(phoneNumber, contactName || undefined, aiInstructions || undefined),
    onSuccess: (data: any) => {
      toast({
        title: 'Call initiated!',
        description: `AI agent is now calling ${data.phone}`,
      });
      
      // Save conversation ID for fetching transcript later
      if (data.conversationId) {
        setConversationId(data.conversationId);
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

  // Fetch conversation details for current call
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
      const data = query.state.data as any;
      if (!data?.analysis?.transcript_summary) {
        return 5000;
      }
      return false;
    },
  }) as { data: any; refetch: any };

  // Fetch all conversations list from ElevenLabs
  const { data: conversationsListData, isLoading: isLoadingConversations, refetch: refetchConversations } = useQuery<{ conversations: Conversation[] }>({
    queryKey: ['/api/calls/conversations'],
    queryFn: async () => {
      const response = await fetch('/api/calls/conversations?page_size=20');
      if (!response.ok) {
        throw new Error('Failed to fetch conversations');
      }
      return response.json();
    },
    refetchInterval: 10000,
  });

  // Fetch selected conversation detail for modal
  const { data: selectedConversationData, isLoading: isLoadingDetail } = useQuery<ConversationDetail>({
    queryKey: ['/api/calls/conversation', selectedConversationId],
    queryFn: async () => {
      const response = await fetch(`/api/calls/conversation/${selectedConversationId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch conversation details');
      }
      return response.json();
    },
    enabled: !!selectedConversationId && isDetailOpen,
  });

  const formatDuration = (seconds?: number) => {
    if (!seconds) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (unixSecs?: number) => {
    if (!unixSecs) return 'N/A';
    const date = new Date(unixSecs * 1000);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  const openConversationDetail = (convId: string) => {
    setSelectedConversationId(convId);
    setIsDetailOpen(true);
  };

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
      <header className="border-b border-gray-100 bg-white">
        <div className="px-8 py-3 flex items-center justify-center">
          <img src={aiNextLogo} alt="AI NEXT" className="h-12" />
        </div>
      </header>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[calc(100vh-73px)]">
        {/* Left Panel - Branding & Features */}
        <div className="p-8 lg:p-12 bg-white border-r border-gray-100">
          <div className="max-w-xl">
            {/* AI Call Center Badge */}
            <div className="inline-flex items-center gap-2 bg-teal-50 border border-teal-100 rounded-full px-4 py-2 mb-8">
              <Phone className="h-4 w-4 text-teal-600" />
              <span className="text-sm font-medium text-teal-700">AI Call Center</span>
            </div>

            {/* Main Heading */}
            <h1 className="text-4xl lg:text-5xl font-semibold text-gray-900 mb-10 leading-tight tracking-tight">
              Your <span className="text-teal-600">AI Sales Caller</span> for<br />Upselling & Cross-Selling
            </h1>

            {/* Feature Cards */}
            <div className="grid grid-cols-3 gap-4 mb-8">
              <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="bg-teal-50 rounded-xl w-10 h-10 flex items-center justify-center mb-3">
                  <Phone className="h-5 w-5 text-teal-600" />
                </div>
                <h3 className="text-sm font-semibold text-gray-900 mb-1">High-Volume Calling</h3>
                <p className="text-xs text-gray-500 leading-relaxed">Reach thousands of customers simultaneously with automated AI dialing.</p>
              </div>
              
              <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="bg-teal-50 rounded-xl w-10 h-10 flex items-center justify-center mb-3">
                  <TrendingUp className="h-5 w-5 text-teal-600" />
                </div>
                <h3 className="text-sm font-semibold text-gray-900 mb-1">Personalized Offers</h3>
                <p className="text-xs text-gray-500 leading-relaxed">The AI tailors upselling & cross-selling recommendations for every customer.</p>
              </div>
              
              <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="bg-teal-50 rounded-xl w-10 h-10 flex items-center justify-center mb-3">
                  <FileText className="h-5 w-5 text-teal-600" />
                </div>
                <h3 className="text-sm font-semibold text-gray-900 mb-1">Instant Insights</h3>
                <p className="text-xs text-gray-500 leading-relaxed">Get real-time transcripts, summaries, and conversion indicators.</p>
              </div>
            </div>

            {/* Book a Demo CTA */}
            <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-6 mb-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white/90 text-sm mb-1">Want to build one for your company?</p>
                  <p className="text-white font-semibold">Book a demo with our team</p>
                </div>
                <a 
                  href="https://calendly.com/raza-ai-next/30min"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button 
                    className="bg-white text-slate-900 hover:bg-slate-100 font-medium rounded-xl px-5"
                    data-testid="button-book-demo"
                  >
                    <Calendar className="h-4 w-4 mr-2" />
                    Book a Demo
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </a>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex flex-wrap gap-2">
              <button className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-xl transition-all" data-testid="nav-outbound-calls">
                Outbound Calls
              </button>
              <button className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-xl transition-all" data-testid="nav-sales-offers">
                Sales Offers
              </button>
              <button className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-xl transition-all" data-testid="nav-transcripts">
                Transcripts
              </button>
              <button className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-xl transition-all" data-testid="nav-campaign-analytics">
                Campaign Analytics
              </button>
            </div>
          </div>
        </div>

        {/* Right Panel - Call Interface */}
        <div className="p-8 lg:p-12 bg-gray-50/30 overflow-y-auto">
          <div className="max-w-xl mx-auto space-y-6">
            {/* Calling Card */}
            <Card className="border border-gray-200 shadow-lg shadow-gray-200/50 rounded-2xl overflow-hidden bg-white">
          <CardContent className="p-8">
            <form onSubmit={handleInstantCall} className="space-y-6">
              <div className="text-center mb-6">
                <div className="mx-auto w-16 h-16 bg-gradient-to-br from-teal-500 to-teal-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-teal-200">
                  <Phone className="h-8 w-8 text-white" />
                </div>
                <h2 className="text-2xl font-semibold text-gray-900 mb-2 tracking-tight">Initiate Customer Call</h2>
                <p className="text-gray-500">
                  Enter customer details to start an AI-powered outreach call
                </p>
              </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="phone-input" className="block text-sm font-medium text-gray-700 mb-2">
                  Customer Phone Number *
                </label>
                <Input
                  id="phone-input"
                  type="tel"
                  placeholder="+90 532 123 4567"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="h-14 text-lg border-gray-200 focus:border-teal-500 focus:ring-teal-500 rounded-xl bg-gray-50/50"
                  data-testid="input-phone-number"
                  disabled={instantCallMutation.isPending}
                />
                <p className="text-xs text-gray-400 mt-1.5">
                  Enter a number with country code (+90) or international format
                </p>
              </div>

              <div>
                <label htmlFor="name-input" className="block text-sm font-medium text-gray-700 mb-2">
                  Customer Name (Optional)
                </label>
                <Input
                  id="name-input"
                  type="text"
                  placeholder="Mert Yilmaz"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="h-12 border-gray-200 focus:border-teal-500 focus:ring-teal-500 rounded-xl bg-gray-50/50"
                  data-testid="input-contact-name"
                  disabled={instantCallMutation.isPending}
                />
              </div>

              <div>
                <label htmlFor="ai-instructions" className="block text-sm font-medium text-gray-700 mb-2">
                  Campaign Instructions (Optional)
                </label>
                <Textarea
                  id="ai-instructions"
                  placeholder="Example: Promote Platinm Credit Card with 10x rewards.."
                  value={aiInstructions}
                  onChange={(e) => setAiInstructions(e.target.value)}
                  className="h-24 resize-none border-gray-200 focus:border-teal-500 focus:ring-teal-500 rounded-xl bg-gray-50/50"
                  data-testid="input-ai-instructions"
                  disabled={instantCallMutation.isPending}
                />
                <p className="text-xs text-gray-400 mt-1.5">
                  Specify the product/service to promote and key talking points
                </p>
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full h-14 text-lg font-medium bg-teal-600 hover:bg-teal-700 shadow-lg shadow-teal-200 hover:shadow-xl hover:shadow-teal-300 transition-all rounded-xl"
                disabled={instantCallMutation.isPending || !phoneNumber.trim()}
                data-testid="button-start-call"
              >
                <Phone className="h-5 w-5 mr-2" />
                {instantCallMutation.isPending ? 'Initiating Call...' : 'Start Customer Call'}
              </Button>
            </div>

              <div className="bg-teal-50/50 border border-teal-100 rounded-xl p-5 mt-6">
                <div className="text-sm text-gray-600 space-y-2">
                  <p className="font-medium text-teal-700 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    Platform Benefits:
                  </p>
                  <ul className="space-y-1.5 ml-6 text-gray-500">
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

        {/* Call Transcription Section */}
        <Card className="border border-gray-200 shadow-lg shadow-gray-200/50 rounded-2xl overflow-hidden bg-white">
          <CardHeader className="border-b border-gray-100 bg-white pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl flex items-center justify-center shadow-md shadow-teal-200">
                <MessageSquare className="h-5 w-5 text-white" />
              </div>
              <div>
                <CardTitle className="text-xl font-semibold text-gray-900 tracking-tight">
                  Call Transcription
                </CardTitle>
                <p className="text-sm text-gray-500">Recent conversation history from your AI agent</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoadingConversations ? (
              <div className="p-8 text-center">
                <div className="animate-pulse">
                  <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-sm text-gray-400">Loading conversations...</p>
                </div>
              </div>
            ) : conversationsListData?.conversations && conversationsListData.conversations.length > 0 ? (
              <div className="divide-y divide-gray-100">
                {/* Table Header */}
                <div className="grid grid-cols-12 gap-2 px-4 py-3 bg-gray-50 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <div className="col-span-4">Date</div>
                  <div className="col-span-3">Duration</div>
                  <div className="col-span-2 text-center">Messages</div>
                  <div className="col-span-3 text-right">Status</div>
                </div>
                
                {/* Conversation Rows */}
                {conversationsListData.conversations.map((conv: Conversation) => (
                  <div
                    key={conv.conversation_id}
                    onClick={() => openConversationDetail(conv.conversation_id)}
                    className="grid grid-cols-12 gap-2 px-4 py-4 hover:bg-teal-50/50 cursor-pointer transition-colors items-center group"
                    data-testid={`conversation-row-${conv.conversation_id}`}
                  >
                    <div className="col-span-4">
                      <p className="text-sm font-medium text-teal-600 group-hover:text-teal-700">
                        {formatDate(conv.start_time_unix_secs)}
                      </p>
                    </div>
                    <div className="col-span-3">
                      <div className="flex items-center gap-1.5 text-sm text-gray-600">
                        <Clock className="h-3.5 w-3.5 text-gray-400" />
                        {formatDuration(conv.call_duration_secs)}
                      </div>
                    </div>
                    <div className="col-span-2 text-center">
                      <span className="text-sm font-medium text-teal-600">
                        {conv.message_count || '--'}
                      </span>
                    </div>
                    <div className="col-span-3 flex items-center justify-end gap-2">
                      <Badge 
                        variant="default" 
                        className={`text-xs rounded-md ${
                          conv.status === 'done' 
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-50 border border-emerald-200' 
                            : conv.status === 'processing'
                            ? 'bg-amber-50 text-amber-700 hover:bg-amber-50 border border-amber-200'
                            : 'bg-gray-50 text-gray-600 hover:bg-gray-50 border border-gray-200'
                        }`}
                      >
                        {conv.status === 'done' ? 'Successful' : conv.status}
                      </Badge>
                      <ChevronRight className="h-4 w-4 text-gray-400 group-hover:text-teal-500 transition-colors" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center">
                <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-sm text-gray-500">No conversations yet</p>
                <p className="text-xs text-gray-400 mt-1">Make a call to see transcriptions here</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Conversation Detail Modal */}
        <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] p-0 overflow-hidden">
            <DialogHeader className="p-6 pb-4 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <DialogTitle className="text-xl font-semibold text-gray-900">
                  Conversation Details
                </DialogTitle>
                {selectedConversationData?.analysis?.call_successful && (
                  <Badge 
                    variant="default" 
                    className={`text-sm rounded-lg ${
                      selectedConversationData.analysis.call_successful === 'success' 
                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-50 border border-emerald-200' 
                        : 'bg-red-50 text-red-700 hover:bg-red-50 border border-red-200'
                    }`}
                  >
                    {selectedConversationData.analysis.call_successful === 'success' ? (
                      <><CheckCircle2 className="h-4 w-4 mr-1" /> Successful</>
                    ) : (
                      <><XCircle className="h-4 w-4 mr-1" /> Failed</>
                    )}
                  </Badge>
                )}
              </div>
            </DialogHeader>
            
            {isLoadingDetail ? (
              <div className="p-8 text-center">
                <div className="animate-pulse">
                  <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-sm text-gray-400">Loading conversation...</p>
                </div>
              </div>
            ) : selectedConversationData ? (
              <div className="flex flex-col lg:flex-row h-[70vh]">
                {/* Main Content */}
                <div className="flex-1 overflow-hidden flex flex-col">
                  <Tabs defaultValue="overview" className="flex-1 flex flex-col">
                    <TabsList className="w-full justify-start border-b rounded-none bg-gray-50/50 px-6">
                      <TabsTrigger value="overview" className="rounded-none border-b-2 border-transparent data-[state=active]:border-teal-500 data-[state=active]:bg-transparent data-[state=active]:text-teal-600 font-medium">
                        Overview
                      </TabsTrigger>
                      <TabsTrigger value="transcription" className="rounded-none border-b-2 border-transparent data-[state=active]:border-teal-500 data-[state=active]:bg-transparent data-[state=active]:text-teal-600 font-medium">
                        Transcription
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="overview" className="flex-1 p-6 overflow-auto">
                      <div className="space-y-6">
                        {/* Summary */}
                        <div>
                          <h3 className="text-sm font-medium text-gray-700 mb-3">Summary</h3>
                          <div className="bg-teal-50/50 border border-teal-100 rounded-xl p-4">
                            <p className="text-sm text-gray-700 leading-relaxed">
                              {selectedConversationData.analysis?.transcript_summary || 'No summary available yet.'}
                            </p>
                          </div>
                        </div>

                        {/* Call Status */}
                        <div>
                          <h3 className="text-sm font-medium text-gray-700 mb-3">Call status</h3>
                          <div className="flex items-center gap-2">
                            <Badge 
                              variant="default" 
                              className={`rounded-lg ${
                                selectedConversationData.status === 'done' 
                                  ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-50 border border-emerald-200' 
                                  : 'bg-gray-50 text-gray-600 hover:bg-gray-50 border border-gray-200'
                              }`}
                            >
                              {selectedConversationData.status === 'done' ? 'Successful' : selectedConversationData.status}
                            </Badge>
                          </div>
                        </div>

                        {/* How the call ended */}
                        <div>
                          <h3 className="text-sm font-medium text-gray-700 mb-3">How the call ended</h3>
                          <p className="text-sm text-gray-600">
                            {selectedConversationData.status === 'done' ? 'Call completed' : selectedConversationData.status}
                          </p>
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="transcription" className="flex-1 overflow-hidden p-0">
                      <ScrollArea className="h-full">
                        <div className="p-6 space-y-4">
                          {selectedConversationData.transcript && selectedConversationData.transcript.length > 0 ? (
                            selectedConversationData.transcript.map((msg, idx) => (
                              <div key={idx} className={`flex ${msg.role === 'agent' ? 'justify-start' : 'justify-end'}`}>
                                <div className={`max-w-[80%] ${msg.role === 'agent' ? 'bg-white border border-teal-100' : 'bg-teal-50 border border-teal-200'} rounded-xl p-4 shadow-sm`}>
                                  <div className="flex items-center gap-2 mb-2">
                                    <div className={`w-2 h-2 rounded-full ${msg.role === 'agent' ? 'bg-teal-500' : 'bg-emerald-500'}`} />
                                    <p className="text-xs font-medium text-gray-600">
                                      {msg.role === 'agent' ? 'AI Agent' : 'Customer'}
                                    </p>
                                  </div>
                                  <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                                    {msg.message || msg.text}
                                  </p>
                                  {msg.time_in_call_secs !== undefined && (
                                    <p className="text-xs text-gray-400 mt-2">
                                      {formatDuration(msg.time_in_call_secs)}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="text-center py-12">
                              <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                              <p className="text-sm text-gray-400">No transcription available</p>
                            </div>
                          )}
                        </div>
                      </ScrollArea>
                    </TabsContent>
                  </Tabs>
                </div>

                {/* Metadata Sidebar */}
                <div className="w-full lg:w-64 bg-gray-50 border-t lg:border-t-0 lg:border-l border-gray-200 p-6 space-y-5">
                  <h3 className="text-sm font-medium text-gray-700">Metadata</h3>
                  
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs text-gray-400 mb-1">Date</p>
                      <p className="text-sm font-medium text-gray-900">
                        {formatDate(selectedConversationData.metadata?.start_time_unix_secs)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-400 mb-1">Connection duration</p>
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4 text-gray-400" />
                        <p className="text-sm font-medium text-gray-900">
                          {formatDuration(selectedConversationData.metadata?.duration_secs)}
                        </p>
                      </div>
                    </div>

                    {selectedConversationData.cost !== undefined && (
                      <div>
                        <p className="text-xs text-gray-400 mb-1">Call cost</p>
                        <div className="flex items-center gap-1">
                          <DollarSign className="h-4 w-4 text-gray-400" />
                          <p className="text-sm font-medium text-gray-900">
                            {selectedConversationData.cost} credits
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </DialogContent>
        </Dialog>

        {/* Conversation Details Section */}
        {conversationId && conversationData && (
          <Card className="border border-teal-100 shadow-lg shadow-teal-100/50 rounded-2xl overflow-hidden bg-white">
            <CardHeader className="border-b border-teal-50 bg-gradient-to-r from-teal-50/50 to-white">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl font-semibold text-gray-900 tracking-tight">
                  Call Analytics & Insights
                </CardTitle>
                {conversationData.analysis?.call_successful !== undefined && (
                  <Badge variant={conversationData.analysis.call_successful === 'success' ? 'default' : 'destructive'} className={`text-sm rounded-lg ${conversationData.analysis.call_successful === 'success' ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-50 border border-emerald-200' : ''}`}>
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
                <TabsList className="w-full justify-start border-b rounded-none bg-gray-50/50 p-0">
                  <TabsTrigger value="overview" className="rounded-none border-b-2 border-transparent data-[state=active]:border-teal-500 data-[state=active]:bg-transparent data-[state=active]:text-teal-600 font-medium" data-testid="tab-overview">
                    Overview
                  </TabsTrigger>
                  <TabsTrigger value="transcription" className="rounded-none border-b-2 border-transparent data-[state=active]:border-teal-500 data-[state=active]:bg-transparent data-[state=active]:text-teal-600 font-medium" data-testid="tab-transcription">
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
                          <h3 className="text-sm font-medium text-gray-700 mb-3">Call Summary</h3>
                          <div className="bg-teal-50/50 border border-teal-100 rounded-xl p-4">
                            <p className="text-sm text-gray-700 leading-relaxed">
                              {conversationData.analysis.transcript_summary}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-12">
                          <div className="animate-pulse">
                            <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                            <p className="text-sm text-gray-400">Generating summary...</p>
                          </div>
                        </div>
                      )}

                      {/* Call Status */}
                      <div>
                        <h3 className="text-sm font-medium text-gray-700 mb-3">Outcome Status</h3>
                        <div className="flex items-center gap-2">
                          {conversationData.analysis?.call_successful === 'success' ? (
                            <Badge variant="default" className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 border border-emerald-200 rounded-lg">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              Successful Engagement
                            </Badge>
                          ) : conversationData.analysis?.call_successful ? (
                            <Badge variant="destructive" className="rounded-lg">
                              <XCircle className="h-3 w-3 mr-1" />
                              Unsuccessful
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="bg-teal-50 text-teal-700 rounded-lg">
                              <Clock className="h-3 w-3 mr-1" />
                              Processing...
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Metadata Sidebar */}
                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-4 h-fit">
                      <h3 className="text-sm font-medium text-gray-700">Call Metadata</h3>
                      
                      <div className="space-y-3">
                        {/* Date */}
                        <div>
                          <p className="text-xs text-gray-400 mb-1">Date</p>
                          <p className="text-sm font-medium text-gray-900">
                            {conversationData.metadata?.start_time_unix_secs 
                              ? new Date(conversationData.metadata.start_time_unix_secs * 1000).toLocaleString()
                              : 'N/A'}
                          </p>
                        </div>

                        {/* Duration */}
                        <div>
                          <p className="text-xs text-gray-400 mb-1">Connection duration</p>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4 text-gray-400" />
                            <p className="text-sm font-medium text-gray-900">
                              {conversationData.metadata?.duration_secs 
                                ? `${Math.floor(conversationData.metadata.duration_secs / 60)}:${String(conversationData.metadata.duration_secs % 60).padStart(2, '0')}`
                                : 'N/A'}
                            </p>
                          </div>
                        </div>

                        {/* Credits */}
                        {conversationData.cost !== undefined && (
                          <div>
                            <p className="text-xs text-gray-400 mb-1">Credits (call)</p>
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
                  {conversationData.transcript && Array.isArray(conversationData.transcript) && conversationData.transcript.length > 0 ? (
                    <div className="space-y-4 max-h-[600px] overflow-y-auto">
                      {conversationData.transcript.map((message: any, index: number) => (
                        <div key={index} className={`flex ${message.role === 'agent' ? 'justify-start' : 'justify-end'}`}>
                          <div className={`max-w-[80%] ${message.role === 'agent' ? 'bg-white border border-teal-100' : 'bg-teal-50 border border-teal-200'} rounded-xl p-4 shadow-sm`}>
                            <div className="flex items-center gap-2 mb-2">
                              <div className={`w-2 h-2 rounded-full ${message.role === 'agent' ? 'bg-teal-500' : 'bg-emerald-500'}`} />
                              <p className="text-xs font-medium text-gray-600">
                                {message.role === 'agent' ? 'AI NEXT Agent' : 'Customer'}
                              </p>
                            </div>
                            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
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
                        <p className="text-sm text-gray-400">
                          {conversationData.status === 'ongoing' || conversationData.status === 'in_progress'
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
          </div>
        </div>
      </div>
    </div>
  );
}
