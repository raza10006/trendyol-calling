import { useState, useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/api';
import { Phone, MessageSquare, FileText } from 'lucide-react';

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
    enabled: !!conversationId,
    refetchInterval: (query) => {
      // Keep polling every 5 seconds if conversation is still ongoing
      const data = query.state.data;
      if (data && (data.status === 'ongoing' || data.status === 'in_progress')) {
        return 5000;
      }
      return false;
    },
  });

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
                  <p>• Powered by ElevenLabs voice technology</p>
                  <p>• Real-time conversational AI</p>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Conversation Details Section */}
        {conversationId && (
          <div className="space-y-4">
            {/* Transcription */}
            <Card className="border-2 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <MessageSquare className="h-5 w-5 text-blue-600" />
                  Call Transcription
                </CardTitle>
              </CardHeader>
              <CardContent>
                {conversationData?.transcript ? (
                  <div className="bg-gray-50 rounded-lg p-4 max-h-96 overflow-y-auto">
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">
                      {conversationData.transcript}
                    </p>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="animate-pulse">
                      <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-2" />
                      <p className="text-sm text-gray-500">
                        {conversationData?.status === 'ongoing' || conversationData?.status === 'in_progress'
                          ? 'Call in progress...'
                          : 'Waiting for transcription...'}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Call Summary */}
            <Card className="border-2 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <FileText className="h-5 w-5 text-indigo-600" />
                  Call Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                {conversationData?.analysis?.call_successful !== undefined ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs text-gray-500 mb-1">Status</p>
                        <p className="text-sm font-medium">
                          {conversationData.analysis.call_successful ? (
                            <span className="text-green-600">✓ Successful</span>
                          ) : (
                            <span className="text-red-600">✗ Unsuccessful</span>
                          )}
                        </p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs text-gray-500 mb-1">Duration</p>
                        <p className="text-sm font-medium">
                          {conversationData.metadata?.duration 
                            ? `${Math.round(conversationData.metadata.duration / 1000)}s`
                            : 'N/A'}
                        </p>
                      </div>
                    </div>
                    {conversationData.analysis.call_summary && (
                      <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 mt-3">
                        <p className="text-sm text-indigo-900 whitespace-pre-wrap">
                          {conversationData.analysis.call_summary}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="animate-pulse">
                      <FileText className="h-12 w-12 text-gray-300 mx-auto mb-2" />
                      <p className="text-sm text-gray-500">
                        {conversationData?.status === 'ongoing' || conversationData?.status === 'in_progress'
                          ? 'Call in progress...'
                          : 'Generating summary...'}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}