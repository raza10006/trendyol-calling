import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Phone, Clock, DollarSign, FileText, User, Building2 } from 'lucide-react';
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
  const { data: calls = [], isLoading, refetch } = useQuery<CallRecord[]>({
    queryKey: ['/api/calls/history'],
    refetchInterval: 5000, // Refresh every 5 seconds for live updates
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

                {call.transcriptText && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Transcript</h4>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap" data-testid={`transcript-${call.id}`}>
                      {call.transcriptText}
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
    </div>
  );
}