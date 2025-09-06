import { useQuery } from "@tanstack/react-query";
import { PolishedCard, PolishedCardHeader, PolishedCardContent, PolishedCardTitle } from "@/components/ui/polished-card";
import { PolishedButton } from "@/components/ui/polished-button";
import { PolishedBadge } from "@/components/ui/polished-badge";
import { Users, Megaphone, TrendingUp, Phone, Upload, Play, Calendar } from "lucide-react";

interface UserStats {
  totalLeads: number;
  totalCampaigns: number;
  activeCampaigns: number;
}

export default function PolishedOverview() {
  const { data: stats, isLoading } = useQuery<UserStats>({
    queryKey: ['/api/user/stats'],
  });

  const kpiCards = [
    {
      title: "Total Leads",
      value: stats?.totalLeads || 0,
      icon: Users,
      color: "text-brand"
    },
    {
      title: "Campaigns",
      value: stats?.totalCampaigns || 0,
      icon: Megaphone,
      color: "text-success"
    },
    {
      title: "Conversions",
      value: "12.3%",
      icon: TrendingUp,
      color: "text-warning"
    },
    {
      title: "Active Calls",
      value: "3",
      icon: Phone,
      color: "text-danger"
    }
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="lg:col-span-3">
            <div className="animate-pulse rounded-xl2 border border-border bg-card h-24"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div>
        <h1 className="text-2xl font-semibold text-text-primary">Welcome back, John!</h1>
        <p className="text-text-secondary mt-1">Here's what's happening with your AI calling campaigns today.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* KPI Cards */}
        {kpiCards.map((kpi, index) => {
          const Icon = kpi.icon;
          return (
            <div key={index} className="lg:col-span-3">
              <PolishedCard hover>
                <PolishedCardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-text-muted text-sm font-medium">{kpi.title}</p>
                      <p className="text-2xl font-semibold text-text-primary mt-1">{kpi.value}</p>
                    </div>
                    <div className={`p-2 rounded-lg bg-brand-soft ${kpi.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                </PolishedCardContent>
              </PolishedCard>
            </div>
          );
        })}

        {/* Quick Actions */}
        <div className="lg:col-span-6">
          <PolishedCard>
            <PolishedCardHeader>
              <div className="flex items-center justify-between">
                <PolishedCardTitle>Call Campaign</PolishedCardTitle>
                <PolishedButton variant="primary" data-testid="button-start-campaign">
                  <Play className="w-4 h-4 mr-2" />
                  Start
                </PolishedButton>
              </div>
            </PolishedCardHeader>
            <PolishedCardContent>
              <p className="text-text-muted">
                Choose a campaign and launch up to 20 concurrent calls.
              </p>
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between p-3 rounded-lg bg-bg-subtle">
                  <div>
                    <p className="font-medium text-text-primary">Real Estate Outreach</p>
                    <p className="text-sm text-text-muted">5 leads queued</p>
                  </div>
                  <PolishedBadge variant="success">Running</PolishedBadge>
                </div>
              </div>
            </PolishedCardContent>
          </PolishedCard>
        </div>

        <div className="lg:col-span-6">
          <PolishedCard>
            <PolishedCardHeader>
              <PolishedCardTitle>Upload Lead List</PolishedCardTitle>
            </PolishedCardHeader>
            <PolishedCardContent>
              <div className="rounded-lg border-2 border-dashed border-border bg-bg-muted p-8 text-center text-text-muted transition-colors hover:border-brand hover:bg-brand-soft">
                <Upload className="h-8 w-8 mx-auto mb-3 text-text-muted" />
                <p>Drag and drop CSV or <span className="text-brand font-medium cursor-pointer">browse</span></p>
                <p className="text-xs mt-2">Support for CSV, Excel files</p>
              </div>
            </PolishedCardContent>
          </PolishedCard>
        </div>

        {/* Results Chart */}
        <div className="lg:col-span-7">
          <PolishedCard>
            <PolishedCardHeader>
              <PolishedCardTitle>Campaign Results</PolishedCardTitle>
            </PolishedCardHeader>
            <PolishedCardContent>
              <div className="h-64 flex items-center justify-center bg-bg-subtle rounded-lg">
                <div className="text-center">
                  <TrendingUp className="h-12 w-12 text-text-muted mx-auto mb-3" />
                  <p className="text-text-muted">Chart will display here</p>
                  <p className="text-sm text-text-muted">Results from recent campaigns</p>
                </div>
              </div>
            </PolishedCardContent>
          </PolishedCard>
        </div>

        {/* Calendar Widget */}
        <div className="lg:col-span-5">
          <PolishedCard>
            <PolishedCardHeader>
              <PolishedCardTitle>Calendar</PolishedCardTitle>
            </PolishedCardHeader>
            <PolishedCardContent>
              <div className="h-64 flex items-center justify-center bg-bg-subtle rounded-lg border border-border">
                <div className="text-center">
                  <Calendar className="h-12 w-12 text-text-muted mx-auto mb-3" />
                  <p className="text-text-muted">Calendar integration</p>
                  <p className="text-sm text-text-muted">Upcoming meetings</p>
                </div>
              </div>
            </PolishedCardContent>
          </PolishedCard>
        </div>
      </div>
    </div>
  );
}