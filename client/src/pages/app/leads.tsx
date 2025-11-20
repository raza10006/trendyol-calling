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
import { Phone, MessageSquare, FileText, Clock, DollarSign, CheckCircle2, XCircle } from 'lucide-react';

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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-6">
      <div className="max-w-2xl w-full space-y-6">
        <Card className="border-2 shadow-xl">
          <CardContent className="p-12">
            <form onSubmit={handleInstantCall} className="space-y-6">
              <div className="text-center mb-8">
                <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                  <Phone className="h-8 w-8 text-blue-600" />
                </div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">AI Voice Call</h1>
                <p className="text-gray-600">
                  Enter a phone number and our AI agent will call immediately
                </p>
              </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="phone-input" className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number *
                </label>
                <Input
                  id="phone-input"
                  type="tel"
                  placeholder="+1 (555) 123-4567"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="h-14 text-lg"
                  data-testid="input-phone-number"
                  disabled={instantCallMutation.isPending}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Enter with country code (e.g., +1 for US) or 10-digit number
                </p>
              </div>

              <div>
                <label htmlFor="name-input" className="block text-sm font-medium text-gray-700 mb-2">
                  Contact Name (Optional)
                </label>
                <Input
                  id="name-input"
                  type="text"
                  placeholder="John Doe"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="h-12"
                  data-testid="input-contact-name"
                  disabled={instantCallMutation.isPending}
                />
              </div>

              <div>
                <label htmlFor="ai-instructions" className="block text-sm font-medium text-gray-700 mb-2">
                  AI Instructions (Optional)
                </label>
                <Textarea
                  id="ai-instructions"
                  placeholder="You are a friendly assistant calling to follow up on..."
                  value={aiInstructions}
                  onChange={(e) => setAiInstructions(e.target.value)}
                  className="h-24 resize-none"
                  data-testid="input-ai-instructions"
                  disabled={instantCallMutation.isPending}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Customize how the AI agent should behave during the call
                </p>
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full h-14 text-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                disabled={instantCallMutation.isPending || !phoneNumber.trim()}
                data-testid="button-start-call"
              >
                <Phone className="h-5 w-5 mr-2" />
                {instantCallMutation.isPending ? 'Initiating Call...' : 'Start AI Call'}
              </Button>
            </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-6">
                <div className="text-sm text-blue-800 space-y-1">
                  <p className="font-medium">ℹ️ How it works:</p>
                  <p>• AI agent calls the number immediately</p>
                  <p>• Advanced voice AI technology</p>
                  <p>• Real-time conversational intelligence</p>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Conversation Details Section */}
        {conversationId && conversationData && (
          <Card className="border-2 shadow-lg">
            <CardHeader className="border-b">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl">
                  Conversation Details
                </CardTitle>
                {conversationData.analysis?.call_successful !== undefined && (
                  <Badge variant={conversationData.analysis.call_successful === 'success' ? 'default' : 'destructive'} className="text-sm">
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
                <TabsList className="w-full justify-start border-b rounded-none bg-gray-50 p-0">
                  <TabsTrigger value="overview" className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:bg-transparent">
                    Overview
                  </TabsTrigger>
                  <TabsTrigger value="transcription" className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:bg-transparent">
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
                          <h3 className="text-sm font-semibold text-gray-700 mb-3">Summary</h3>
                          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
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
                        <h3 className="text-sm font-semibold text-gray-700 mb-3">Call status</h3>
                        <div className="flex items-center gap-2">
                          {conversationData.analysis?.call_successful === 'success' ? (
                            <Badge variant="default" className="bg-green-100 text-green-800 hover:bg-green-100">
                              Successful
                            </Badge>
                          ) : conversationData.analysis?.call_successful ? (
                            <Badge variant="destructive">Failed</Badge>
                          ) : (
                            <Badge variant="secondary">Processing...</Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Metadata Sidebar */}
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-4 h-fit">
                      <h3 className="text-sm font-semibold text-gray-700">Metadata</h3>
                      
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
                          <div className={`max-w-[80%] ${message.role === 'agent' ? 'bg-white border border-gray-200' : 'bg-blue-50 border border-blue-200'} rounded-lg p-4`}>
                            <div className="flex items-center gap-2 mb-2">
                              <div className={`w-2 h-2 rounded-full ${message.role === 'agent' ? 'bg-green-500' : 'bg-blue-500'}`} />
                              <p className="text-xs font-semibold text-gray-700">
                                {message.role === 'agent' ? conversationData.agent_name || 'AI Agent' : 'User'}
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