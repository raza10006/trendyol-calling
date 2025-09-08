import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { 
  BarChart3,
  TrendingUp,
  Phone,
  Clock,
  Calendar,
  Filter
} from 'lucide-react';
import { ago } from '@/lib/date';

export default function ResultsPage() {
  const [selectedCampaign, setSelectedCampaign] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<string>('7d');

  // Fetch campaigns for filter
  const { data: campaigns = [] } = useQuery({
    queryKey: ['/api/campaigns'],
    enabled: true
  });

  // Calculate date range for API calls
  const getDateRange = () => {
    const now = new Date();
    let from: Date;
    
    switch (dateRange) {
      case '7d':
        from = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        from = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        from = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        from = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }
    
    return { from: from.toISOString(), to: now.toISOString() };
  };

  const { from, to } = getDateRange();

  // Real API calls for analytics data
  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: ['/api/results/summary', selectedCampaign, from, to],
    queryFn: async (): Promise<any> => {
      const params = new URLSearchParams();
      if (selectedCampaign && selectedCampaign !== 'all') params.append('campaignId', selectedCampaign);
      params.append('from', from);
      params.append('to', to);
      
      const response = await fetch(`/api/results/summary?${params}`, {
        headers: { 'Authorization': 'Bearer dev-token' }
      });
      if (!response.ok) throw new Error('Failed to fetch summary');
      return response.json();
    }
  });

  const { data: timeseriesData, isLoading: timeseriesLoading } = useQuery({
    queryKey: ['/api/results/timeseries', selectedCampaign, from, to, 'day'],
    queryFn: async (): Promise<any> => {
      const params = new URLSearchParams();
      if (selectedCampaign && selectedCampaign !== 'all') params.append('campaignId', selectedCampaign);
      params.append('from', from);
      params.append('to', to);
      params.append('interval', 'day');
      
      const response = await fetch(`/api/results/timeseries?${params}`, {
        headers: { 'Authorization': 'Bearer dev-token' }
      });
      if (!response.ok) throw new Error('Failed to fetch timeseries');
      return response.json();
    }
  });

  const { data: hourlyTimeseries } = useQuery({
    queryKey: ['/api/results/timeseries', selectedCampaign, from, to, 'hour'],
    queryFn: async (): Promise<any> => {
      const params = new URLSearchParams();
      if (selectedCampaign && selectedCampaign !== 'all') params.append('campaignId', selectedCampaign);
      params.append('from', from);
      params.append('to', to);
      params.append('interval', 'hour');
      
      const response = await fetch(`/api/results/timeseries?${params}`, {
        headers: { 'Authorization': 'Bearer dev-token' }
      });
      if (!response.ok) throw new Error('Failed to fetch hourly timeseries');
      return response.json();
    }
  });

  // Transform API data for charts
  const dispositionsData = summary ? [
    { name: 'Interested', value: summary.dispositions.interested, color: '#10b981' },
    { name: 'Callback', value: summary.dispositions.callback, color: '#3b82f6' },
    { name: 'Not Interested', value: summary.dispositions.not_interested, color: '#ef4444' },
    { name: 'Voicemail', value: summary.dispositions.voicemail, color: '#f59e0b' },
    { name: 'Bad Number', value: summary.dispositions.bad_number, color: '#6b7280' },
  ] : [];

  const dailyTrendData = timeseriesData ? timeseriesData.map((item: any) => ({
    day: new Date(item.ts).toLocaleDateString('en-US', { weekday: 'short' }),
    date: item.ts,
    completed: item.completed,
    failed: item.failed,
    interested: item.interested
  })) : [];

  const hourlyData = hourlyTimeseries ? hourlyTimeseries.map((item: any) => ({
    hour: new Date(item.ts).toLocaleTimeString('en-US', { hour: 'numeric', hour12: true }),
    calls: item.completed + item.failed,
    completed: item.completed,
    failed: item.failed
  })) : [];

  // Calculate metrics from real data
  const totalCalls = summary?.calls.total || 0;
  const answerRate = summary ? (summary.answer_rate * 100).toFixed(1) : '0.0';
  const avgCallLength = summary?.avg_duration_seconds 
    ? `${Math.floor(summary.avg_duration_seconds / 60)}:${(summary.avg_duration_seconds % 60).toString().padStart(2, '0')}`
    : '0:00';
  const conversionRate = summary ? (summary.interested_rate * 100).toFixed(1) : '0.0';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Results</h1>
          <p className="text-gray-600">Campaign performance and analytics</p>
        </div>
        <div className="flex items-center space-x-3">
          <select 
            value={selectedCampaign || 'all'}
            onChange={(e) => setSelectedCampaign(e.target.value === 'all' ? null : e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-1 text-sm"
            data-testid="select-campaign"
          >
            <option value="all">All Campaigns</option>
            {(campaigns as any[]).map((campaign: any) => (
              <option key={campaign.id} value={campaign.id}>
                {campaign.name}
              </option>
            ))}
          </select>
          
          <select 
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-1 text-sm"
            data-testid="select-date-range"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Calls</CardTitle>
            <Phone className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="metric-total-calls">
              {summaryLoading ? '...' : totalCalls}
            </div>
            <p className="text-xs text-muted-foreground">
              {summary ? `${summary.calls.completed} completed, ${summary.calls.failed} failed` : 'Loading...'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Answer Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="metric-answer-rate">
              {summaryLoading ? '...' : `${answerRate}%`}
            </div>
            <p className="text-xs text-muted-foreground">
              {summary ? `${summary.calls.completed} of ${summary.calls.total} connected` : 'Loading...'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Call Length</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="metric-avg-duration">
              {summaryLoading ? '...' : avgCallLength}
            </div>
            <p className="text-xs text-muted-foreground">
              {summary ? `Average call duration` : 'Loading...'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="metric-conversion-rate">
              {summaryLoading ? '...' : `${conversionRate}%`}
            </div>
            <p className="text-xs text-muted-foreground">
              {summary ? `${summary.dispositions.interested} interested of ${summary.calls.completed} completed` : 'Loading...'}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Call Dispositions */}
        <Card>
          <CardHeader>
            <CardTitle>Call Dispositions</CardTitle>
            <p className="text-sm text-gray-600">Breakdown of call outcomes</p>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                {summaryLoading ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="animate-pulse text-gray-500">Loading disposition data...</div>
                  </div>
                ) : dispositionsData.length > 0 ? (
                  <PieChart>
                    <Pie
                      data={dispositionsData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={120}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {dispositionsData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-500">
                    <div className="text-center">
                      <Phone className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p>No call data available</p>
                      <p className="text-xs">Start a campaign to see results</p>
                    </div>
                  </div>
                )}
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-4">
              {dispositionsData.map((item) => (
                <div key={item.name} className="flex items-center text-sm">
                  <div 
                    className="w-3 h-3 rounded mr-2" 
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-gray-600">{item.name}:</span>
                  <span className="ml-1 font-medium">{item.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Daily Trend */}
        <Card>
          <CardHeader>
            <CardTitle>Daily Performance</CardTitle>
            <p className="text-sm text-gray-600">Answered vs failed calls by day</p>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                {timeseriesLoading ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="animate-pulse text-gray-500">Loading chart data...</div>
                  </div>
                ) : (
                  <BarChart data={dailyTrendData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="day" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="completed" fill="#10b981" name="Completed" />
                    <Bar dataKey="failed" fill="#ef4444" name="Failed" />
                    <Bar dataKey="interested" fill="#3b82f6" name="Interested" />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Hourly Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Hourly Call Activity</CardTitle>
          <p className="text-sm text-gray-600">Number of calls made throughout the day</p>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={hourlyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" />
                <YAxis />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="calls" 
                  stroke="#2563eb" 
                  strokeWidth={3}
                  dot={{ fill: '#2563eb', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Best Performing Campaigns */}
      <Card>
        <CardHeader>
          <CardTitle>Campaign Performance</CardTitle>
          <p className="text-sm text-gray-600">Top performing campaigns by conversion rate</p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {(campaigns as any[]).slice(0, 5).map((campaign: any, index: number) => (
              <div key={campaign.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-600 rounded-full text-sm font-medium">
                    {index + 1}
                  </div>
                  <div>
                    <div className="font-medium">{campaign.name}</div>
                    <div className="text-sm text-gray-500">
                      <Badge className="mr-2" variant={campaign.status === 'running' ? 'default' : 'secondary'}>
                        {campaign.status}
                      </Badge>
                      Created {ago(campaign.created_at)}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-medium">
                    {/* Mock conversion rate */}
                    {(Math.random() * 15 + 10).toFixed(1)}%
                  </div>
                  <div className="text-sm text-gray-500">
                    {Math.floor(Math.random() * 50 + 20)} calls
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}