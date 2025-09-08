import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Phone, Clock, DollarSign, FileText, User, Building2, Eye, Mic, TrendingUp } from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';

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
  // Enhanced analytics fields
  durationSeconds?: number;
  costCents?: number;
  currency?: string;
  summary?: string;
  agentSessionId?: string;
  conversationId?: string;
  lead: {
    name: string;
    phone: string;
  } | null;
  campaign: {
    name: string;
  } | null;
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

export default function CallHistoryPage() {
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data: calls = [], isLoading, refetch } = useQuery<CallRecord[]>({
    queryKey: ['/api/calls/history'],
    refetchInterval: 5000, // Refresh every 5 seconds for live updates
  });

  const openTranscriptModal = (call: CallRecord) => {
    setSelectedCall(call);
    setIsModalOpen(true);
  };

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
          {calls.map((call) => (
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
                  
                  {(call.durationSeconds || call.duration) && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Phone className="h-4 w-4" />
                      <span>
                        {call.durationSeconds 
                          ? `${Math.floor(call.durationSeconds / 60)}:${(call.durationSeconds % 60).toString().padStart(2, '0')}`
                          : call.duration 
                            ? `${Math.floor(call.duration / 60)}:${(call.duration % 60).toString().padStart(2, '0')}`
                            : '0:00'
                        }
                      </span>
                    </div>
                  )}
                  
                  {(call.costCents || call.cost) && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <DollarSign className="h-4 w-4" />
                      <span>
                        {call.costCents 
                          ? `$${(call.costCents / 100).toFixed(3)}` 
                          : call.cost || '$0.000'
                        }
                      </span>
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

                {/* Enhanced call summary and transcript preview */}
                {call.summary && (
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <h4 className="text-sm font-medium text-blue-900 mb-2 flex items-center gap-2">
                      <TrendingUp className="h-4 w-4" />
                      Call Summary
                    </h4>
                    <p className="text-sm text-blue-800" data-testid={`summary-${call.id}`}>
                      {call.summary}
                    </p>
                  </div>
                )}

                {call.transcriptText && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="text-sm font-medium text-gray-900 flex items-center gap-2">
                        <Mic className="h-4 w-4" />
                        Transcript
                      </h4>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openTranscriptModal(call)}
                        data-testid={`button-view-transcript-${call.id}`}
                        className="text-xs"
                      >
                        <Eye className="h-3 w-3 mr-1" />
                        View Full
                      </Button>
                    </div>
                    <p className="text-sm text-gray-700 line-clamp-3" data-testid={`transcript-preview-${call.id}`}>
                      {call.transcriptText.length > 200 
                        ? `${call.transcriptText.slice(0, 200)}...` 
                        : call.transcriptText}
                    </p>
                  </div>
                )}

                <div className="mt-3 text-xs text-gray-500">
                  Created {formatDistanceToNow(new Date(call.createdAt), { addSuffix: true })}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ENHANCED TRANSCRIPT MODAL */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh]" data-testid="transcript-modal">
          {selectedCall && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  <Mic className="h-5 w-5 text-blue-600" />
                  Call Transcript - {selectedCall.lead?.name || 'Unknown Contact'}
                  <Badge variant={getOutcomeBadgeVariant(selectedCall.outcome)} className="ml-2">
                    {selectedCall.outcome || 'pending'}
                  </Badge>
                </DialogTitle>
              </DialogHeader>

              {/* Call Analytics Summary */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg mb-4">
                <div className="text-center">
                  <div className="text-sm text-gray-500">Duration</div>
                  <div className="font-semibold" data-testid="modal-duration">
                    {selectedCall.durationSeconds 
                      ? `${Math.floor(selectedCall.durationSeconds / 60)}:${(selectedCall.durationSeconds % 60).toString().padStart(2, '0')}`
                      : selectedCall.duration 
                        ? `${Math.floor(selectedCall.duration / 60)}:${(selectedCall.duration % 60).toString().padStart(2, '0')}`
                        : '0:00'
                    }
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-sm text-gray-500">Cost</div>
                  <div className="font-semibold" data-testid="modal-cost">
                    {selectedCall.costCents 
                      ? `$${(selectedCall.costCents / 100).toFixed(3)}` 
                      : selectedCall.cost || '$0.000'}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-sm text-gray-500">Started</div>
                  <div className="font-semibold text-xs" data-testid="modal-started">
                    {selectedCall.startedAt 
                      ? format(new Date(selectedCall.startedAt), 'MMM d, h:mm a')
                      : 'Not started'}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-sm text-gray-500">Campaign</div>
                  <div className="font-semibold text-xs" data-testid="modal-campaign">
                    {selectedCall.campaign?.name || 'Unknown'}
                  </div>
                </div>
              </div>

              {/* Call Summary */}
              {selectedCall.summary && (
                <div className="mb-4">
                  <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    Call Summary
                  </h3>
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-blue-800" data-testid="modal-summary">
                      {selectedCall.summary}
                    </p>
                  </div>
                  <Separator className="my-4" />
                </div>
              )}

              {/* Full Transcript */}
              <div className="space-y-2">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Full Transcript
                </h3>
                <ScrollArea className="h-[400px] w-full border rounded-lg p-4">
                  <div className="space-y-4">
                    {selectedCall.transcriptText ? (
                      <div className="whitespace-pre-wrap text-sm leading-relaxed" data-testid="modal-full-transcript">
                        {selectedCall.transcriptText}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                        <p>No transcript available for this call</p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </div>

              {/* Call Details */}
              <div className="pt-4 border-t">
                <div className="flex justify-between items-center text-xs text-gray-500">
                  <div>
                    Call ID: <span className="font-mono">{selectedCall.id}</span>
                  </div>
                  {selectedCall.conversationId && (
                    <div>
                      Conversation: <span className="font-mono">{selectedCall.conversationId.slice(-12)}</span>
                    </div>
                  )}
                  <div>
                    Created: {format(new Date(selectedCall.createdAt), 'MMM d, yyyy h:mm a')}
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}