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
import { Phone, MessageSquare, FileText, Clock, DollarSign, CheckCircle2, XCircle, TrendingUp, ArrowRight } from 'lucide-react';
import aiNextLogo from '@assets/image_1765292448041.png';

export default function LeadsPage() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [contactName, setContactName] = useState('');
  const [aiInstructions, setAiInstructions] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const { toast } = useToast();

  const instantCallMutation = useMutation({
    mutationFn: () => api.instantCall(phoneNumber, contactName || undefined, aiInstructions || undefined),
    onSuccess: (data: any) => {
      toast({
        title: 'Call initiated!',
        description: `AI agent is now calling ${data.phone}`,
      });
      
      if (data.conversationId) {
        setConversationId(data.conversationId);
      }
      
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
      <header className="border-b border-gray-100">
        <div className="px-8 py-4 flex items-center justify-center">
          <img src={aiNextLogo} alt="AI NEXT" className="h-12 opacity-90" />
        </div>
      </header>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[calc(100vh-73px)]">
        {/* Left Panel - Branding & Features */}
        <div className="p-8 lg:p-16 bg-white border-r border-gray-100">
          <div className="max-w-lg">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-100 rounded-full px-4 py-1.5 mb-8">
              <div className="w-2 h-2 bg-emerald-500 rounded-full" />
              <span className="text-sm font-medium text-emerald-700">AI Call Center</span>
            </div>

            {/* Main Heading */}
            <h1 className="text-4xl lg:text-5xl font-semibold text-gray-900 mb-6 leading-tight tracking-tight">
              Seamless, intelligent,<br />
              and human-like <span className="text-emerald-600">AI calls</span><br />
              Experience
            </h1>

            <p className="text-gray-500 text-lg mb-10 leading-relaxed">
              Build a no-code AI phone call system with our AI voice agents; stop missing calls.
            </p>

            {/* CTA Buttons */}
            <div className="flex items-center gap-4 mb-16">
              <button className="inline-flex items-center gap-2 text-gray-700 font-medium hover:text-gray-900 transition-colors" data-testid="nav-get-started">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </button>
              <button className="bg-gray-900 text-white px-6 py-3 rounded-full font-medium hover:bg-gray-800 transition-colors" data-testid="nav-schedule-demo">
                Schedule a Demo
              </button>
            </div>

            {/* Feature Cards */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100">
                <div className="bg-white rounded-xl w-10 h-10 flex items-center justify-center mb-4 shadow-sm border border-gray-100">
                  <Phone className="h-5 w-5 text-emerald-600" />
                </div>
                <h3 className="text-sm font-semibold text-gray-900 mb-2">High-Volume Calling</h3>
                <p className="text-xs text-gray-500 leading-relaxed">Reach thousands of customers simultaneously.</p>
              </div>
              
              <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100">
                <div className="bg-white rounded-xl w-10 h-10 flex items-center justify-center mb-4 shadow-sm border border-gray-100">
                  <TrendingUp className="h-5 w-5 text-emerald-600" />
                </div>
                <h3 className="text-sm font-semibold text-gray-900 mb-2">Personalized Offers</h3>
                <p className="text-xs text-gray-500 leading-relaxed">AI tailors recommendations for every customer.</p>
              </div>
              
              <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100">
                <div className="bg-white rounded-xl w-10 h-10 flex items-center justify-center mb-4 shadow-sm border border-gray-100">
                  <FileText className="h-5 w-5 text-emerald-600" />
                </div>
                <h3 className="text-sm font-semibold text-gray-900 mb-2">Instant Insights</h3>
                <p className="text-xs text-gray-500 leading-relaxed">Real-time transcripts and summaries.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel - Call Interface */}
        <div className="p-8 lg:p-16 bg-gray-50/50 overflow-y-auto">
          <div className="max-w-md mx-auto space-y-6">
            {/* Calling Card */}
            <Card className="border border-gray-200 shadow-sm rounded-2xl bg-white">
              <CardContent className="p-8">
                <form onSubmit={handleInstantCall} className="space-y-6">
                  <div className="text-center mb-8">
                    <div className="mx-auto w-14 h-14 bg-emerald-500 rounded-2xl flex items-center justify-center mb-5 shadow-lg shadow-emerald-500/20">
                      <Phone className="h-6 w-6 text-white" />
                    </div>
                    <h2 className="text-xl font-semibold text-gray-900 mb-2">Initiate Customer Call</h2>
                    <p className="text-gray-500 text-sm">
                      Enter customer details to start an AI-powered call
                    </p>
                  </div>

                  <div className="space-y-5">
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
                        className="h-12 text-base border-gray-200 rounded-xl focus:border-emerald-500 focus:ring-emerald-500 bg-gray-50"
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
                        className="h-12 border-gray-200 rounded-xl focus:border-emerald-500 focus:ring-emerald-500 bg-gray-50"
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
                        className="h-24 resize-none border-gray-200 rounded-xl focus:border-emerald-500 focus:ring-emerald-500 bg-gray-50"
                        data-testid="input-ai-instructions"
                        disabled={instantCallMutation.isPending}
                      />
                      <p className="text-xs text-gray-400 mt-1.5">
                        Specify the product/service to promote
                      </p>
                    </div>

                    <Button
                      type="submit"
                      size="lg"
                      className="w-full h-12 text-base font-medium bg-emerald-500 hover:bg-emerald-600 rounded-xl shadow-lg shadow-emerald-500/20 transition-all"
                      disabled={instantCallMutation.isPending || !phoneNumber.trim()}
                      data-testid="button-start-call"
                    >
                      <Phone className="h-4 w-4 mr-2" />
                      {instantCallMutation.isPending ? 'Initiating Call...' : 'Start Customer Call'}
                    </Button>
                  </div>

                  <div className="bg-gray-50 border border-gray-100 rounded-xl p-5 mt-6">
                    <div className="text-sm text-gray-600 space-y-2">
                      <p className="font-medium text-gray-700 flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-emerald-500" />
                        Platform Benefits
                      </p>
                      <ul className="space-y-1.5 ml-6 text-gray-500">
                        <li>• Instant AI-powered customer engagement</li>
                        <li>• Personalized product recommendations</li>
                        <li>• Real-time conversation analytics</li>
                      </ul>
                    </div>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Conversation Details Section */}
            {conversationId && conversationData && (
              <Card className="border border-gray-200 shadow-sm rounded-2xl bg-white">
                <CardHeader className="border-b border-gray-100 bg-gray-50/50 rounded-t-2xl">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-semibold text-gray-900">
                      Call Analytics & Insights
                    </CardTitle>
                    {conversationData.analysis?.call_successful !== undefined && (
                      <Badge variant={conversationData.analysis.call_successful === 'success' ? 'default' : 'destructive'} className={`text-xs ${conversationData.analysis.call_successful === 'success' ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0' : ''}`}>
                        {conversationData.analysis.call_successful === 'success' ? (
                          <><CheckCircle2 className="h-3 w-3 mr-1" /> Successful</>
                        ) : (
                          <><XCircle className="h-3 w-3 mr-1" /> Failed</>
                        )}
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <Tabs defaultValue="overview" className="w-full">
                    <TabsList className="w-full justify-start border-b rounded-none bg-white p-0">
                      <TabsTrigger value="overview" className="rounded-none border-b-2 border-transparent data-[state=active]:border-emerald-500 data-[state=active]:bg-transparent data-[state=active]:text-emerald-600 font-medium" data-testid="tab-overview">
                        Overview
                      </TabsTrigger>
                      <TabsTrigger value="transcription" className="rounded-none border-b-2 border-transparent data-[state=active]:border-emerald-500 data-[state=active]:bg-transparent data-[state=active]:text-emerald-600 font-medium" data-testid="tab-transcription">
                        Transcription
                      </TabsTrigger>
                    </TabsList>

                    {/* Overview Tab */}
                    <TabsContent value="overview" className="p-6 space-y-6">
                      <div className="grid grid-cols-1 gap-6">
                        {/* Summary Section */}
                        {conversationData.analysis?.transcript_summary ? (
                          <div>
                            <h3 className="text-sm font-medium text-gray-700 mb-3">Call Summary</h3>
                            <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
                              <p className="text-sm text-gray-700 leading-relaxed">
                                {conversationData.analysis.transcript_summary}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center py-12">
                            <div className="animate-pulse">
                              <FileText className="h-10 w-10 text-gray-300 mx-auto mb-3" />
                              <p className="text-sm text-gray-400">Generating summary...</p>
                            </div>
                          </div>
                        )}

                        {/* Call Metadata */}
                        <div className="grid grid-cols-3 gap-4">
                          <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                            <p className="text-xs text-gray-400 mb-1">Date</p>
                            <p className="text-sm font-medium text-gray-900">
                              {conversationData.metadata?.start_time_unix_secs 
                                ? new Date(conversationData.metadata.start_time_unix_secs * 1000).toLocaleDateString()
                                : 'N/A'}
                            </p>
                          </div>
                          <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                            <p className="text-xs text-gray-400 mb-1">Duration</p>
                            <p className="text-sm font-medium text-gray-900">
                              {conversationData.metadata?.duration_secs 
                                ? `${Math.floor(conversationData.metadata.duration_secs / 60)}:${String(conversationData.metadata.duration_secs % 60).padStart(2, '0')}`
                                : 'N/A'}
                            </p>
                          </div>
                          {conversationData.cost !== undefined && (
                            <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                              <p className="text-xs text-gray-400 mb-1">Credits</p>
                              <p className="text-sm font-medium text-gray-900">
                                {conversationData.cost}
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Call Status */}
                        <div>
                          <h3 className="text-sm font-medium text-gray-700 mb-3">Outcome Status</h3>
                          <div className="flex items-center gap-2">
                            {conversationData.analysis?.call_successful === 'success' ? (
                              <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0">
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                Successful Engagement
                              </Badge>
                            ) : conversationData.analysis?.call_successful ? (
                              <Badge variant="destructive">
                                <XCircle className="h-3 w-3 mr-1" />
                                Unsuccessful
                              </Badge>
                            ) : (
                              <Badge className="bg-gray-100 text-gray-600 border-0">
                                <Clock className="h-3 w-3 mr-1" />
                                Processing...
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </TabsContent>

                    {/* Transcription Tab */}
                    <TabsContent value="transcription" className="p-6">
                      {conversationData.transcript && Array.isArray(conversationData.transcript) && conversationData.transcript.length > 0 ? (
                        <div className="space-y-3 max-h-[500px] overflow-y-auto">
                          {conversationData.transcript.map((message: any, index: number) => (
                            <div key={index} className={`flex ${message.role === 'agent' ? 'justify-start' : 'justify-end'}`}>
                              <div className={`max-w-[85%] ${message.role === 'agent' ? 'bg-white border border-gray-200' : 'bg-emerald-50 border border-emerald-100'} rounded-xl p-4`}>
                                <div className="flex items-center gap-2 mb-2">
                                  <div className={`w-1.5 h-1.5 rounded-full ${message.role === 'agent' ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                                  <p className="text-xs font-medium text-gray-500">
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
                            <MessageSquare className="h-10 w-10 text-gray-300 mx-auto mb-3" />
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
