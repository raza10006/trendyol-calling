import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Plus, Play, Pause, Edit } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { Campaign } from "@shared/schema";

export default function Campaigns() {
  const [showCreateForm, setShowCreateForm] = useState(false);

  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ["/api/campaigns"],
  });

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "running":
        return "bg-chart-2/10 text-chart-2";
      case "paused":
        return "bg-chart-3/10 text-chart-3";
      case "draft":
        return "bg-muted text-muted-foreground";
      case "completed":
        return "bg-chart-1/10 text-chart-1";
      default:
        return "bg-secondary text-secondary-foreground";
    }
  };

  const getProgressColor = (status: string) => {
    switch (status) {
      case "running":
        return "bg-chart-2";
      case "paused":
        return "bg-chart-3";
      default:
        return "bg-muted";
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/4"></div>
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 bg-muted rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Mock data for demonstration
  const mockCampaigns = [
    {
      id: "1",
      name: "Real Estate Outreach",
      status: "running",
      leads: 347,
      called: 89,
      interested: 23,
      progress: 25.6
    },
    {
      id: "2", 
      name: "Solar Sales Follow-up",
      status: "paused",
      leads: 234,
      called: 156,
      interested: 34,
      progress: 66.7
    },
    {
      id: "3",
      name: "Insurance Prospects", 
      status: "draft",
      leads: 567,
      called: 0,
      interested: 0,
      progress: 0
    }
  ];

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Campaigns</h2>
          <p className="text-muted-foreground">Create and manage your calling campaigns</p>
        </div>
        <Button 
          onClick={() => setShowCreateForm(true)}
          data-testid="button-new-campaign"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Campaign
        </Button>
      </div>

      {/* Create Campaign Form Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle>Create New Campaign</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Campaign Name</label>
                  <input 
                    type="text" 
                    className="w-full mt-1 px-3 py-2 border border-input rounded-md"
                    placeholder="Enter campaign name"
                    data-testid="input-campaign-name"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">System Prompt</label>
                  <textarea 
                    className="w-full mt-1 px-3 py-2 border border-input rounded-md h-24"
                    placeholder="Enter AI agent instructions"
                    data-testid="textarea-system-prompt"
                  />
                </div>
                <div className="flex justify-end space-x-2">
                  <Button 
                    variant="outline" 
                    onClick={() => setShowCreateForm(false)}
                    data-testid="button-cancel-campaign"
                  >
                    Cancel
                  </Button>
                  <Button data-testid="button-create-campaign">
                    Create Campaign
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Campaigns Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {mockCampaigns.map((campaign) => (
          <Card key={campaign.id} className="border border-border">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-foreground">{campaign.name}</h3>
                <Badge className={getStatusVariant(campaign.status)}>
                  {campaign.status.charAt(0).toUpperCase() + campaign.status.slice(1)}
                </Badge>
              </div>
              
              <div className="space-y-3 mb-6">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Leads</span>
                  <span className="text-sm font-medium text-foreground">{campaign.leads}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Called</span>
                  <span className="text-sm font-medium text-foreground">{campaign.called}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Interested</span>
                  <span className="text-sm font-medium text-foreground">{campaign.interested}</span>
                </div>
              </div>

              <div className="mb-4">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Progress</span>
                  <span className="text-muted-foreground">{campaign.progress}%</span>
                </div>
                <Progress value={campaign.progress} className="h-2" />
              </div>

              <div className="flex space-x-2">
                {campaign.status === "running" ? (
                  <Button 
                    variant="secondary" 
                    size="sm" 
                    className="flex-1"
                    data-testid={`button-pause-${campaign.id}`}
                  >
                    <Pause className="w-3 h-3 mr-1" />
                    Pause
                  </Button>
                ) : campaign.status === "paused" ? (
                  <Button 
                    size="sm" 
                    className="flex-1"
                    data-testid={`button-resume-${campaign.id}`}
                  >
                    <Play className="w-3 h-3 mr-1" />
                    Resume
                  </Button>
                ) : (
                  <Button 
                    size="sm" 
                    className="flex-1"
                    data-testid={`button-start-${campaign.id}`}
                  >
                    <Play className="w-3 h-3 mr-1" />
                    Start
                  </Button>
                )}
                <Button 
                  variant="secondary" 
                  size="sm" 
                  className="flex-1"
                  data-testid={`button-edit-${campaign.id}`}
                >
                  <Edit className="w-3 h-3 mr-1" />
                  Edit
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
