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
import { Phone, MessageSquare, FileText, Clock, DollarSign, CheckCircle2, XCircle, TrendingUp, Users, Shield, Zap, CircleDot, ArrowRight, Calendar } from 'lucide-react';
import aiNextLogo from '@assets/image_1765292448041.png';

export default function LeadsPage() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [contactName, setContactName] = useState('');
  const [aiInstructions, setAiInstructions] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(null);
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
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Header */}
      <header className="border-b border-slate-100 bg-white/80 backdrop-blur-sm">
        <div className="px-8 py-3 flex items-center justify-center">
          <img src={aiNextLogo} alt="AI NEXT" className="h-12 opacity-90" />
        </div>
      </header>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[calc(100vh-73px)]">
        {/* Left Panel - Branding & Features */}
        <div className="p-8 lg:p-12 bg-gradient-to-br from-slate-50/80 to-white border-r border-slate-100">
          <div className="max-w-xl">
            {/* AI Call Center Badge */}
            <div className="inline-flex items-center gap-2 bg-violet-50 border border-violet-100 rounded-full px-4 py-2 mb-8">
              <Phone className="h-4 w-4 text-violet-600" />
              <span className="text-sm font-medium text-violet-700">AI Call Center</span>
            </div>

            {/* Main Heading */}
            <h1 className="text-4xl lg:text-5xl font-semibold text-slate-900 mb-10 leading-tight tracking-tight">
              Your <span className="text-violet-600">AI Sales Caller</span> for<br />Upselling & Cross-Selling
            </h1>

            {/* Feature Cards */}
            <div className="grid grid-cols-3 gap-4 mb-8">
              <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="bg-violet-50 rounded-xl w-10 h-10 flex items-center justify-center mb-3">
                  <Phone className="h-5 w-5 text-violet-600" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 mb-1">High-Volume Calling</h3>
                <p className="text-xs text-slate-500 leading-relaxed">Reach thousands of customers simultaneously with automated AI dialing.</p>
              </div>
              
              <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="bg-emerald-50 rounded-xl w-10 h-10 flex items-center justify-center mb-3">
                  <TrendingUp className="h-5 w-5 text-emerald-600" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 mb-1">Personalized Offers</h3>
                <p className="text-xs text-slate-500 leading-relaxed">The AI tailors upselling & cross-selling recommendations for every customer.</p>
              </div>
              
              <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="bg-violet-50 rounded-xl w-10 h-10 flex items-center justify-center mb-3">
                  <FileText className="h-5 w-5 text-violet-600" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 mb-1">Instant Insights</h3>
                <p className="text-xs text-slate-500 leading-relaxed">Get real-time transcripts, summaries, and conversion indicators.</p>
              </div>
            </div>

            {/* Book a Demo CTA */}
            <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-6 mb-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white/90 text-sm mb-1">Want to build one for your company?</p>
                  <p className="text-white font-semibold">Book a demo with our team</p>
                </div>
                <Button 
                  className="bg-white text-slate-900 hover:bg-slate-100 font-medium rounded-xl px-5"
                  data-testid="button-book-demo"
                >
                  <Calendar className="h-4 w-4 mr-2" />
                  Book a Demo
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex flex-wrap gap-2">
              <button className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all" data-testid="nav-outbound-calls">
                Outbound Calls
              </button>
              <button className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all" data-testid="nav-sales-offers">
                Sales Offers
              </button>
              <button className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all" data-testid="nav-transcripts">
                Transcripts
              </button>
              <button className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all" data-testid="nav-campaign-analytics">
                Campaign Analytics
              </button>
            </div>
          </div>
        </div>

        {/* Right Panel - Call Interface */}
        <div className="p-8 lg:p-12 bg-white overflow-y-auto">
          <div className="max-w-xl mx-auto space-y-6">
            {/* Calling Card */}
            <Card className="border border-slate-200/60 shadow-lg shadow-slate-200/50 rounded-2xl overflow-hidden">
          <CardContent className="p-8">
            <form onSubmit={handleInstantCall} className="space-y-6">
              <div className="text-center mb-6">
                <div className="mx-auto w-16 h-16 bg-gradient-to-br from-violet-500 to-violet-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-violet-200">
                  <Phone className="h-8 w-8 text-white" />
                </div>
                <h2 className="text-2xl font-semibold text-slate-900 mb-2 tracking-tight">Initiate Customer Call</h2>
                <p className="text-slate-500">
                  Enter customer details to start an AI-powered outreach call
                </p>
              </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="phone-input" className="block text-sm font-medium text-slate-700 mb-2">
                  Customer Phone Number *
                </label>
                <Input
                  id="phone-input"
                  type="tel"
                  placeholder="+90 532 123 4567"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="h-14 text-lg border-slate-200 focus:border-violet-500 focus:ring-violet-500 rounded-xl bg-slate-50/50"
                  data-testid="input-phone-number"
                  disabled={instantCallMutation.isPending}
                />
                <p className="text-xs text-slate-400 mt-1.5">
                  Enter a number with country code (+90) or international format
                </p>
              </div>

              <div>
                <label htmlFor="name-input" className="block text-sm font-medium text-slate-700 mb-2">
                  Customer Name (Optional)
                </label>
                <Input
                  id="name-input"
                  type="text"
                  placeholder="Mert Yilmaz"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="h-12 border-slate-200 focus:border-violet-500 focus:ring-violet-500 rounded-xl bg-slate-50/50"
                  data-testid="input-contact-name"
                  disabled={instantCallMutation.isPending}
                />
              </div>

              <div>
                <label htmlFor="ai-instructions" className="block text-sm font-medium text-slate-700 mb-2">
                  Campaign Instructions (Optional)
                </label>
                <Textarea
                  id="ai-instructions"
                  placeholder="Example: Promote Platinm Credit Card with 10x rewards.."
                  value={aiInstructions}
                  onChange={(e) => setAiInstructions(e.target.value)}
                  className="h-24 resize-none border-slate-200 focus:border-violet-500 focus:ring-violet-500 rounded-xl bg-slate-50/50"
                  data-testid="input-ai-instructions"
                  disabled={instantCallMutation.isPending}
                />
                <p className="text-xs text-slate-400 mt-1.5">
                  Specify the product/service to promote and key talking points
                </p>
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full h-14 text-lg font-medium bg-gradient-to-r from-violet-600 to-violet-700 hover:from-violet-700 hover:to-violet-800 shadow-lg shadow-violet-200 hover:shadow-xl hover:shadow-violet-300 transition-all rounded-xl"
                disabled={instantCallMutation.isPending || !phoneNumber.trim()}
                data-testid="button-start-call"
              >
                <Phone className="h-5 w-5 mr-2" />
                {instantCallMutation.isPending ? 'Initiating Call...' : 'Start Customer Call'}
              </Button>
            </div>

              <div className="bg-gradient-to-r from-violet-50 to-slate-50 border border-violet-100 rounded-xl p-5 mt-6">
                <div className="text-sm text-slate-600 space-y-2">
                  <p className="font-medium text-violet-700 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    Platform Benefits:
                  </p>
                  <ul className="space-y-1.5 ml-6 text-slate-500">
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

        {/* Conversation Details Section */}
        {conversationId && conversationData && (
          <Card className="border border-violet-100 shadow-lg shadow-violet-100/50 rounded-2xl overflow-hidden">
            <CardHeader className="border-b border-violet-50 bg-gradient-to-r from-violet-50/50 to-white">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl font-semibold text-slate-900 tracking-tight">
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
                <TabsList className="w-full justify-start border-b rounded-none bg-slate-50/50 p-0">
                  <TabsTrigger value="overview" className="rounded-none border-b-2 border-transparent data-[state=active]:border-violet-500 data-[state=active]:bg-transparent data-[state=active]:text-violet-600 font-medium" data-testid="tab-overview">
                    Overview
                  </TabsTrigger>
                  <TabsTrigger value="transcription" className="rounded-none border-b-2 border-transparent data-[state=active]:border-violet-500 data-[state=active]:bg-transparent data-[state=active]:text-violet-600 font-medium" data-testid="tab-transcription">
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
                          <h3 className="text-sm font-medium text-slate-700 mb-3">Call Summary</h3>
                          <div className="bg-gradient-to-br from-violet-50 to-slate-50 border border-violet-100 rounded-xl p-4">
                            <p className="text-sm text-slate-700 leading-relaxed">
                              {conversationData.analysis.transcript_summary}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-12">
                          <div className="animate-pulse">
                            <FileText className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                            <p className="text-sm text-slate-400">Generating summary...</p>
                          </div>
                        </div>
                      )}

                      {/* Call Status */}
                      <div>
                        <h3 className="text-sm font-medium text-slate-700 mb-3">Outcome Status</h3>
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
                            <Badge variant="secondary" className="bg-violet-50 text-violet-700 rounded-lg">
                              <Clock className="h-3 w-3 mr-1" />
                              Processing...
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Metadata Sidebar */}
                    <div className="bg-gradient-to-br from-slate-50 to-violet-50/30 border border-slate-200/60 rounded-xl p-4 space-y-4 h-fit">
                      <h3 className="text-sm font-medium text-slate-700">Call Metadata</h3>
                      
                      <div className="space-y-3">
                        {/* Date */}
                        <div>
                          <p className="text-xs text-slate-400 mb-1">Date</p>
                          <p className="text-sm font-medium text-slate-900">
                            {conversationData.metadata?.start_time_unix_secs 
                              ? new Date(conversationData.metadata.start_time_unix_secs * 1000).toLocaleString()
                              : 'N/A'}
                          </p>
                        </div>

                        {/* Duration */}
                        <div>
                          <p className="text-xs text-slate-400 mb-1">Connection duration</p>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4 text-slate-400" />
                            <p className="text-sm font-medium text-slate-900">
                              {conversationData.metadata?.duration_secs 
                                ? `${Math.floor(conversationData.metadata.duration_secs / 60)}:${String(conversationData.metadata.duration_secs % 60).padStart(2, '0')}`
                                : 'N/A'}
                            </p>
                          </div>
                        </div>

                        {/* Credits */}
                        {conversationData.cost !== undefined && (
                          <div>
                            <p className="text-xs text-slate-400 mb-1">Credits (call)</p>
                            <div className="flex items-center gap-1">
                              <DollarSign className="h-4 w-4 text-slate-400" />
                              <p className="text-sm font-medium text-slate-900">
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
                          <div className={`max-w-[80%] ${message.role === 'agent' ? 'bg-white border border-violet-100' : 'bg-gradient-to-br from-violet-50 to-slate-50 border border-violet-200'} rounded-xl p-4 shadow-sm`}>
                            <div className="flex items-center gap-2 mb-2">
                              <div className={`w-2 h-2 rounded-full ${message.role === 'agent' ? 'bg-violet-500' : 'bg-emerald-500'}`} />
                              <p className="text-xs font-medium text-slate-600">
                                {message.role === 'agent' ? 'AI NEXT Agent' : 'Customer'}
                              </p>
                            </div>
                            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                              {message.message || message.text}
                            </p>
                            {message.time_in_call_secs !== undefined && (
                              <p className="text-xs text-slate-400 mt-2">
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
                        <MessageSquare className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                        <p className="text-sm text-slate-400">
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
