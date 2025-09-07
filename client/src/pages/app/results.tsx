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
  const [selectedCampaign, setSelectedCampaign] = useState<string>('all');
  const [dateRange, setDateRange] = useState<string>('7d');

  // Fetch campaigns for filter
  const { data: campaigns = [] } = useQuery({
    queryKey: ['/api/campaigns'],
    enabled: true
  });

  // Mock aggregated data (in real app, this would come from API)
  const dispositionsData = [
    { name: 'Interested', value: 35, color: '#10b981' },
    { name: 'Callback', value: 22, color: '#3b82f6' },
    { name: 'Not Interested', value: 28, color: '#ef4444' },
    { name: 'Voicemail', value: 12, color: '#f59e0b' },
    { name: 'Bad Number', value: 3, color: '#6b7280' },
  ];

  const hourlyData = [
    { hour: '9AM', calls: 12 },
    { hour: '10AM', calls: 18 },
    { hour: '11AM', calls: 22 },
    { hour: '12PM', calls: 15 },
    { hour: '1PM', calls: 8 },
    { hour: '2PM', calls: 25 },
    { hour: '3PM', calls: 28 },
    { hour: '4PM', calls: 32 },
    { hour: '5PM', calls: 20 },
  ];

  const dailyTrendData = [
    { day: 'Mon', answered: 45, failed: 12 },
    { day: 'Tue', answered: 52, failed: 8 },
    { day: 'Wed', answered: 38, failed: 15 },
    { day: 'Thu', answered: 62, failed: 6 },
    { day: 'Fri', answered: 58, failed: 10 },
    { day: 'Sat', answered: 35, failed: 8 },
    { day: 'Sun', answered: 42, failed: 12 },
  ];

  const totalCalls = dispositionsData.reduce((sum, item) => sum + item.value, 0);
  const answerRate = ((totalCalls - dispositionsData.find(d => d.name === 'Bad Number')!.value) / totalCalls * 100).toFixed(1);
  const avgCallLength = '2:34'; // Mock data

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
            value={selectedCampaign}
            onChange={(e) => setSelectedCampaign(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-1 text-sm"
            data-testid="select-campaign"
          >
            <option value="all">All Campaigns</option>
            {campaigns.map((campaign: any) => (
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
            <div className="text-2xl font-bold">{totalCalls}</div>
            <p className="text-xs text-muted-foreground">+12% from last period</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Answer Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{answerRate}%</div>
            <p className="text-xs text-muted-foreground">+3.2% from last period</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Call Length</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgCallLength}</div>
            <p className="text-xs text-muted-foreground">+15s from last period</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {((dispositionsData.find(d => d.name === 'Interested')!.value / totalCalls) * 100).toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">+2.1% from last period</p>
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
                <BarChart data={dailyTrendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="answered" fill="#10b981" name="Answered" />
                  <Bar dataKey="failed" fill="#ef4444" name="Failed" />
                </BarChart>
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
            {campaigns.slice(0, 5).map((campaign: any, index: number) => (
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