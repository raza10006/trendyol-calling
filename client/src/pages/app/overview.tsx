import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { 
  Users, 
  Megaphone, 
  TrendingUp, 
  Phone, 
  Plus,
  Upload,
  Calendar,
  Activity
} from 'lucide-react';

export default function OverviewPage() {
  const [isPolling, setIsPolling] = useState(true);

  // Fetch user data  
  const { data: user } = useQuery({
    queryKey: ['/api/users/me'],
    enabled: true,
    refetchInterval: isPolling ? 5000 : false
  });

  // Fetch real analytics data for KPIs
  const today = new Date();
  const last7Days = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

  const { data: weeklyResults } = useQuery({
    queryKey: ['/api/results/summary', null, last7Days.toISOString(), today.toISOString()],
    queryFn: async (): Promise<any> => {
      const params = new URLSearchParams();
      params.append('from', last7Days.toISOString());
      params.append('to', today.toISOString());
      
      const response = await fetch(`/api/results/summary?${params}`, {
        headers: { 'Authorization': 'Bearer dev-token' }
      });
      if (!response.ok) return null;
      return response.json();
    }
  });

  const { data: campaigns = [] } = useQuery({
    queryKey: ['/api/campaigns']
  });

  const { data: leads = [] } = useQuery({
    queryKey: ['/api/leads']
  });

  // Calculate KPIs from real data
  const kpis = {
    totalLeads: Array.isArray(leads) ? leads.length : 0,
    activeCampaigns: Array.isArray(campaigns) ? campaigns.filter((c: any) => c.status === 'running').length : 0,
    conversions: weeklyResults?.dispositions?.interested || 0,
    activeCalls: weeklyResults?.calls?.total || 0
  };

  // Fetch real performance data for chart
  const { data: timeseriesData } = useQuery({
    queryKey: ['/api/results/timeseries', null, last7Days.toISOString(), today.toISOString()],
    queryFn: async (): Promise<any> => {
      const params = new URLSearchParams();
      params.append('from', last7Days.toISOString());
      params.append('to', today.toISOString());
      params.append('interval', 'day');
      
      const response = await fetch(`/api/results/timeseries?${params}`, {
        headers: { 'Authorization': 'Bearer dev-token' }
      });
      if (!response.ok) return [];
      return response.json();
    }
  });

  const recentPerformance = timeseriesData ? timeseriesData.map((item: any) => ({
    day: new Date(item.ts).toLocaleDateString('en-US', { weekday: 'short' }),
    completed: item.completed,
    failed: item.failed,
    interested: item.interested
  })) : [];

  useEffect(() => {
    // Clean up polling on unmount
    return () => setIsPolling(false);
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Overview</h1>
          <p className="text-gray-600">Monitor your AI calling campaigns and performance</p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant="secondary" className="bg-green-100 text-green-700">
            <Activity className="h-3 w-3 mr-1" />
            Live Updates
          </Badge>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Leads</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="overview-total-leads">{kpis.totalLeads}</div>
            <p className="text-xs text-muted-foreground">Ready for outreach</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Campaigns</CardTitle>
            <Megaphone className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="overview-active-campaigns">{kpis.activeCampaigns}</div>
            <p className="text-xs text-muted-foreground">Currently running</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversions</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="overview-conversions">{kpis.conversions}</div>
            <p className="text-xs text-muted-foreground">
              {weeklyResults ? 'This week' : 'Interested prospects'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Calls</CardTitle>
            <Phone className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="overview-total-calls">{kpis.activeCalls}</div>
            <p className="text-xs text-muted-foreground">
              {weeklyResults ? 'Total this week' : 'In progress now'}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Action Cards */}
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Plus className="h-5 w-5 mr-2" />
                Start Campaign
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-gray-600">Launch a new AI calling campaign</p>
              <Button 
                className="w-full" 
                data-testid="button-start-campaign"
              >
                Create Campaign
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Upload className="h-5 w-5 mr-2" />
                Upload Leads
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-gray-600">Import contacts from CSV file</p>
              <Button 
                variant="outline" 
                className="w-full"
                data-testid="button-upload-leads"
              >
                Upload CSV
              </Button>
            </CardContent>
          </Card>

          {/* Calendar Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calendar className="h-5 w-5 mr-2" />
                Meeting Calendar
              </CardTitle>
            </CardHeader>
            <CardContent>
              {user?.booking_link ? (
                <div className="space-y-3">
                  <p className="text-sm text-gray-600">Calendar integration active</p>
                  <div className="h-32 bg-gray-50 rounded-md border-2 border-dashed border-gray-300 flex items-center justify-center">
                    <p className="text-xs text-gray-500">Calendar preview</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-gray-600">Connect your calendar for booking links</p>
                  <Button variant="outline" size="sm" className="w-full">
                    Set up calendar
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Performance Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Performance</CardTitle>
            <p className="text-sm text-gray-600">Daily call outcomes over the last 7 days</p>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={recentPerformance}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="completed" fill="#10b981" name="Completed" />
                  <Bar dataKey="failed" fill="#ef4444" name="Failed" />
                  <Bar dataKey="interested" fill="#3b82f6" name="Interested" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}