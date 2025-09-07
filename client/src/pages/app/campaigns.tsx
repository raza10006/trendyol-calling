import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/api';
import { 
  Plus, 
  Play, 
  Pause, 
  Eye, 
  Megaphone,
  Clock,
  Users,
  BarChart3,
  Settings
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function CampaignsPage() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    agent_preset_id: '',
    system_prompt: '',
    max_concurrency: 5,
    window_start: '09:00',
    window_end: '18:00'
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch campaigns
  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ['/api/campaigns'],
    enabled: true,
    refetchInterval: 5000 // Poll every 5s for live updates
  });

  // Create campaign mutation
  const createMutation = useMutation({
    mutationFn: api.createCampaign,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns'] });
      setIsCreateModalOpen(false);
      setFormData({
        name: '',
        agent_preset_id: '',
        system_prompt: '',
        max_concurrency: 5,
        window_start: '09:00',
        window_end: '18:00'
      });
      toast({
        title: 'Campaign created',
        description: 'Your campaign has been created successfully',
      });
    },
    onError: (error: any) => {
      toast({
        variant: 'destructive',
        title: 'Creation failed',
        description: error.message,
      });
    }
  });

  // Start campaign mutation
  const startMutation = useMutation({
    mutationFn: api.startCampaign,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns'] });
      toast({
        title: 'Campaign started',
        description: 'Your campaign is now running',
      });
    },
    onError: (error: any) => {
      toast({
        variant: 'destructive',
        title: 'Start failed',
        description: error.message,
      });
    }
  });

  // Pause campaign mutation
  const pauseMutation = useMutation({
    mutationFn: api.pauseCampaign,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns'] });
      toast({
        title: 'Campaign paused',
        description: 'Your campaign has been paused',
      });
    },
    onError: (error: any) => {
      toast({
        variant: 'destructive',
        title: 'Pause failed',
        description: error.message,
      });
    }
  });

  const handleCreateCampaign = () => {
    if (!formData.name.trim()) {
      toast({
        variant: 'destructive',
        title: 'Name required',
        description: 'Please enter a campaign name',
      });
      return;
    }

    createMutation.mutate(formData);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'running': return 'bg-green-100 text-green-700';
      case 'paused': return 'bg-yellow-100 text-yellow-700';
      case 'draft': return 'bg-gray-100 text-gray-700';
      case 'completed': return 'bg-blue-100 text-blue-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Campaigns</h1>
          <p className="text-gray-600">Manage your AI calling campaigns</p>
        </div>
        <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-campaign">
              <Plus className="h-4 w-4 mr-2" />
              Create Campaign
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Create New Campaign</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <label className="block text-sm font-medium mb-1">Campaign Name *</label>
                <Input
                  placeholder="e.g. Q1 Real Estate Outreach"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  data-testid="input-campaign-name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">System Prompt</label>
                <Textarea
                  placeholder="Instructions for the AI agent (optional)"
                  value={formData.system_prompt}
                  onChange={(e) => setFormData({ ...formData, system_prompt: e.target.value })}
                  className="h-24"
                  data-testid="input-system-prompt"
                />
                <p className="text-xs text-gray-500 mt-1">Max 8,000 characters</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Max Concurrency</label>
                  <Input
                    type="number"
                    min="1"
                    max="20"
                    value={formData.max_concurrency}
                    onChange={(e) => setFormData({ ...formData, max_concurrency: parseInt(e.target.value) })}
                    data-testid="input-max-concurrency"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Agent ID</label>
                  <Input
                    placeholder="Optional"
                    value={formData.agent_preset_id}
                    onChange={(e) => setFormData({ ...formData, agent_preset_id: e.target.value })}
                    data-testid="input-agent-id"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Window Start</label>
                  <Input
                    type="time"
                    value={formData.window_start}
                    onChange={(e) => setFormData({ ...formData, window_start: e.target.value })}
                    data-testid="input-window-start"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Window End</label>
                  <Input
                    type="time"
                    value={formData.window_end}
                    onChange={(e) => setFormData({ ...formData, window_end: e.target.value })}
                    data-testid="input-window-end"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button 
                  variant="outline" 
                  onClick={() => setIsCreateModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleCreateCampaign}
                  disabled={createMutation.isPending}
                  data-testid="button-save-campaign"
                >
                  Create Campaign
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Campaigns</CardTitle>
            <Megaphone className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{campaigns.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Running</CardTitle>
            <Play className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{campaigns.filter((c: any) => c.status === 'running').length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Paused</CardTitle>
            <Pause className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{campaigns.filter((c: any) => c.status === 'paused').length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Draft</CardTitle>
            <Settings className="h-4 w-4 text-gray-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{campaigns.filter((c: any) => c.status === 'draft').length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Campaigns Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {campaigns.map((campaign: any) => (
          <Card key={campaign.id} data-testid={`card-campaign-${campaign.id}`}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{campaign.name}</CardTitle>
                <Badge className={getStatusColor(campaign.status)}>
                  {campaign.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="flex items-center text-gray-600">
                    <Users className="h-4 w-4 mr-1" />
                    Concurrency
                  </div>
                  <div className="font-medium">{campaign.max_concurrency}</div>
                </div>
                <div>
                  <div className="flex items-center text-gray-600">
                    <Clock className="h-4 w-4 mr-1" />
                    Window
                  </div>
                  <div className="font-medium">{campaign.window_start} - {campaign.window_end}</div>
                </div>
              </div>

              <div className="text-xs text-gray-500">
                Created {formatDistanceToNow(new Date(campaign.created_at), { addSuffix: true })}
              </div>

              <div className="flex items-center space-x-2">
                {campaign.status === 'draft' || campaign.status === 'paused' ? (
                  <Button 
                    size="sm" 
                    onClick={() => startMutation.mutate(campaign.id)}
                    disabled={startMutation.isPending}
                    data-testid={`button-start-${campaign.id}`}
                  >
                    <Play className="h-4 w-4 mr-1" />
                    Start
                  </Button>
                ) : campaign.status === 'running' ? (
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => pauseMutation.mutate(campaign.id)}
                    disabled={pauseMutation.isPending}
                    data-testid={`button-pause-${campaign.id}`}
                  >
                    <Pause className="h-4 w-4 mr-1" />
                    Pause
                  </Button>
                ) : null}
                
                <Button 
                  size="sm" 
                  variant="outline"
                  data-testid={`button-view-${campaign.id}`}
                >
                  <Eye className="h-4 w-4 mr-1" />
                  View
                </Button>
                
                <Button 
                  size="sm" 
                  variant="outline"
                  data-testid={`button-stats-${campaign.id}`}
                >
                  <BarChart3 className="h-4 w-4 mr-1" />
                  Stats
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {campaigns.length === 0 && (
        <div className="text-center py-12">
          <Megaphone className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No campaigns yet</h3>
          <p className="text-gray-600 mb-4">Create your first AI calling campaign to get started</p>
          <Button onClick={() => setIsCreateModalOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Campaign
          </Button>
        </div>
      )}
    </div>
  );
}