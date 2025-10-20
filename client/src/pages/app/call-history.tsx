import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Phone, Clock, DollarSign, FileText, User, Building2, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface CallRecord {
  id: string;
  elevenLabsConversationId: string;
  startedAt: string | null;
  endedAt: string | null;
  outcome: string | null;
  duration: number | null;
  cost: string | null;
  transcriptText: string | null;
  disposition: string | null;
  createdAt: string;
  lead: {
    name: string;
    phone: string;
  } | null;
  campaign: {
    name: string;
  } | null;
}

interface ConversationDetails {
  agent_id: string;
  conversation_id: string;
  status: string;
  transcript: Array<{
    role: string;
    message: string;
    time_in_call_secs: number;
  }>;
  analysis: {
    call_successful: boolean;
    transcript_summary: string;
    evaluation_criteria_results?: Record<string, any>;
  } | null;
  metadata?: {
    call_duration_secs?: number;
  };
}

function getOutcomeBadgeVariant(outcome: string | null) {
  switch (outcome) {
    case 'completed':
      return 'default';
    case 'in_progress':
      return 'secondary';
    case 'failed':
      return 'destructive';
    default:
      return 'outline';
  }
}

function getDispositionBadgeVariant(disposition: string | null) {
  switch (disposition) {
    case 'interested':
      return 'default';
    case 'callback':
      return 'secondary';
    case 'not_interested':
      return 'outline';
    case 'bad_number':
    case 'voicemail':
      return 'destructive';
    default:
      return 'outline';
  }
}

function CallDetailsSection({ conversationId }: { conversationId: string }) {
  const { data: conversation, isLoading, error } = useQuery<ConversationDetails>({
    queryKey: ['/api/calls/conversation', conversationId],
    queryFn: async () => {
      const response = await fetch(`/api/calls/conversation/${conversationId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token') || 'dev-token'}`,
        },
      });
      if (!response.ok) {
        throw new Error('Failed to fetch conversation details');
      }
      return response.json();
    },
    enabled: !!conversationId,
  });

  if (isLoading) {
    return (
      <div className="mt-4 p-6 bg-gray-50 rounded-lg flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-gray-600 mr-2" />
        <span className="text-sm text-gray-600">Loading conversation details...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-4 p-6 bg-red-50 rounded-lg">
        <p className="text-sm text-red-600">Failed to load conversation details. The conversation may not be available yet.</p>
      </div>
    );
  }

  if (!conversation) {
    return null;
  }

  return (
    <div className="mt-4 border-t pt-4" data-testid={`conversation-details-${conversationId}`}>
      <Tabs defaultValue="summary" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="summary" data-testid="tab-summary">Summary</TabsTrigger>
          <TabsTrigger value="transcript" data-testid="tab-transcript">Transcription</TabsTrigger>
        </TabsList>

        <TabsContent value="summary" className="mt-4">
          <div className="p-4 bg-blue-50 rounded-lg">
            <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Call Summary
            </h4>
            {conversation.analysis?.transcript_summary ? (
              <p className="text-sm text-gray-700 leading-relaxed" data-testid="summary-text">
                {conversation.analysis.transcript_summary}
              </p>
            ) : (
              <p className="text-sm text-gray-500 italic">No summary available for this conversation yet.</p>
            )}

            {conversation.metadata?.call_duration_secs && (
              <div className="mt-4 pt-3 border-t border-blue-200">
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    <span>Duration: {Math.floor(conversation.metadata.call_duration_secs / 60)}:{(conversation.metadata.call_duration_secs % 60).toString().padStart(2, '0')}</span>
                  </div>
                  <Badge variant={conversation.analysis?.call_successful ? 'default' : 'secondary'}>
                    {conversation.analysis?.call_successful ? 'Successful' : 'Status: ' + conversation.status}
                  </Badge>
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="transcript" className="mt-4">
          <div className="p-4 bg-gray-50 rounded-lg max-h-96 overflow-y-auto">
            <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Full Transcript
            </h4>
            {conversation.transcript && conversation.transcript.length > 0 ? (
              <div className="space-y-3" data-testid="transcript-messages">
                {conversation.transcript.map((entry, index) => (
                  <div 
                    key={index} 
                    className={`p-3 rounded-lg ${
                      entry.role === 'agent' 
                        ? 'bg-green-100 border-l-4 border-green-500' 
                        : 'bg-white border-l-4 border-blue-500'
                    }`}
                    data-testid={`transcript-message-${index}`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-semibold uppercase text-gray-700">
                        {entry.role === 'agent' ? '🤖 AI Agent' : '👤 Customer'}
                      </span>
                      <span className="text-xs text-gray-500">
                        {entry.time_in_call_secs ? `${entry.time_in_call_secs}s` : ''}
                      </span>
                    </div>
                    <p className="text-sm text-gray-800">{entry.message}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 italic">No transcript available for this conversation yet.</p>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function CallHistoryPage() {
  const [expandedCallId, setExpandedCallId] = useState<string | null>(null);

  const { data: calls = [], isLoading, refetch } = useQuery<CallRecord[]>({
    queryKey: ['/api/calls/history'],
    refetchInterval: 5000,
  });

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Call History</h1>
          <p className="text-gray-600">Live logs from ElevenLabs AI calling system</p>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-6 bg-gray-200 rounded mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6" data-testid="call-history-page">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900" data-testid="page-title">
            Call History
          </h1>
          <p className="text-gray-600">
            Live logs from ElevenLabs AI calling system • Auto-refreshing every 5 seconds
          </p>
        </div>
        <Button onClick={() => refetch()} data-testid="button-refresh">
          Refresh Now
        </Button>
      </div>

      {calls.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Phone className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No calls yet</h3>
            <p className="text-gray-600 mb-4">
              Start a campaign to see call history and live logs here
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {calls.map((call) => {
            const isExpanded = expandedCallId === call.id;

            return (
              <Card key={call.id} className="hover:shadow-md transition-shadow" data-testid={`call-card-${call.id}`}>
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="flex items-center gap-3 text-lg">
                        <User className="h-5 w-5 text-blue-600" />
                        {call.lead?.name || 'Unknown Contact'}
                        <Badge variant="outline" className="font-mono text-xs">
                          {call.lead?.phone || 'No phone'}
                        </Badge>
                      </CardTitle>
                      <CardDescription className="flex items-center gap-2 mt-1">
                        <Building2 className="h-4 w-4" />
                        {call.campaign?.name || 'Unknown Campaign'}
                      </CardDescription>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge variant={getOutcomeBadgeVariant(call.outcome)} data-testid={`badge-outcome-${call.id}`}>
                        {call.outcome || 'pending'}
                      </Badge>
                      {call.disposition && (
                        <Badge variant={getDispositionBadgeVariant(call.disposition)} data-testid={`badge-disposition-${call.id}`}>
                          {call.disposition}
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent className="pt-0">
                  <div className="grid md:grid-cols-4 gap-4 mb-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Clock className="h-4 w-4" />
                      <span>
                        {call.startedAt 
                          ? formatDistanceToNow(new Date(call.startedAt), { addSuffix: true })
                          : 'Not started'
                        }
                      </span>
                    </div>
                    
                    {call.duration && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Phone className="h-4 w-4" />
                        <span>{Math.floor(call.duration / 60)}:{(call.duration % 60).toString().padStart(2, '0')}</span>
                      </div>
                    )}
                    
                    {call.cost && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <DollarSign className="h-4 w-4" />
                        <span>${call.cost}</span>
                      </div>
                    )}
                    
                    {call.elevenLabsConversationId && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <FileText className="h-4 w-4" />
                        <span className="font-mono text-xs truncate">
                          {call.elevenLabsConversationId.slice(-8)}
                        </span>
                      </div>
                    )}
                  </div>

                  {call.elevenLabsConversationId && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setExpandedCallId(isExpanded ? null : call.id)}
                      className="w-full mt-2"
                      data-testid={`button-expand-${call.id}`}
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="h-4 w-4 mr-2" />
                          Hide Details
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-4 w-4 mr-2" />
                          View Summary & Transcript
                        </>
                      )}
                    </Button>
                  )}

                  {isExpanded && call.elevenLabsConversationId && (
                    <CallDetailsSection conversationId={call.elevenLabsConversationId} />
                  )}

                  <div className="mt-3 text-xs text-gray-500">
                    Created {formatDistanceToNow(new Date(call.createdAt), { addSuffix: true })}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
