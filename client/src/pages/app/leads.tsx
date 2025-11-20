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
import { Phone, MessageSquare, FileText, Clock, DollarSign, CheckCircle2, XCircle, TrendingUp, Users } from 'lucide-react';
import mashreqLogo from '@assets/image_1763679997712.png';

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
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-orange-50/30">
      {/* Header with Logo */}
      <div className="bg-white border-b border-orange-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <img src={mashreqLogo} alt="Mashreq Bank" className="h-10" />
          <div className="flex items-center gap-3">
            <TrendingUp className="h-5 w-5 text-orange-500" />
            <span className="text-sm font-semibold text-gray-700">Customer Outreach Platform</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-2xl p-8 text-white shadow-lg">
          <div className="flex items-center gap-4 mb-4">
            <div className="bg-white/20 backdrop-blur-sm rounded-full p-3">
              <Users className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Mashreq Customer Outreach</h1>
              <p className="text-orange-100 text-lg">AI-Powered Upselling & Cross-Selling Platform</p>
            </div>
          </div>
          <p className="text-white/90">
            Connect with your customers instantly using advanced AI voice technology. Drive engagement, boost conversions, and deliver personalized banking solutions.
          </p>
        </div>

        {/* Calling Card */}
        <Card className="border-2 border-orange-100 shadow-xl">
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

        {/* Conversation Details Section */}
        {conversationId && conversationData && (
          <Card className="border-2 border-orange-100 shadow-lg">
            <CardHeader className="border-b border-orange-100 bg-gradient-to-r from-orange-50 to-white">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl font-bold text-gray-900">
                  Call Analytics & Insights
                </CardTitle>
                {conversationData.analysis?.call_successful !== undefined && (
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
                            {conversationData.metadata?.start_time_unix_secs 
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
                              {conversationData.metadata?.duration_secs 
                                ? `${Math.floor(conversationData.metadata.duration_secs / 60)}:${String(conversationData.metadata.duration_secs % 60).padStart(2, '0')}`
                                : 'N/A'}
                            </p>
                          </div>
                        </div>

                        {/* Credits */}
                        {conversationData.cost !== undefined && (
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
                  {conversationData.transcript && Array.isArray(conversationData.transcript) && conversationData.transcript.length > 0 ? (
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
  );
}