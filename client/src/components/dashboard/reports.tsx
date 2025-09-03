import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Phone, TrendingUp, Target, Calendar } from "lucide-react";

export default function Reports() {
  const reportStats = [
    {
      title: "Total Calls",
      value: "2,347",
      change: "+18% vs last month",
      icon: Phone,
      color: "text-chart-1"
    },
    {
      title: "Answer Rate", 
      value: "67%",
      change: "+5% vs last month",
      icon: TrendingUp,
      color: "text-chart-2"
    },
    {
      title: "Conversion Rate",
      value: "26%", 
      change: "+3% vs last month",
      icon: Target,
      color: "text-chart-3"
    },
    {
      title: "Meetings Booked",
      value: "612",
      change: "+22% vs last month", 
      icon: Calendar,
      color: "text-chart-4"
    }
  ];

  const callOutcomes = [
    { label: "Interested", percentage: 26, color: "bg-chart-2" },
    { label: "Callback", percentage: 18, color: "bg-chart-3" },
    { label: "Not Interested", percentage: 33, color: "bg-muted" },
    { label: "No Answer", percentage: 23, color: "bg-destructive" }
  ];

  const campaignPerformance = [
    {
      name: "Real Estate Outreach",
      calls: "347 calls • 89 completed",
      conversion: "28% conversion",
      interested: "23 interested",
      conversionColor: "text-chart-2"
    },
    {
      name: "Solar Sales Follow-up", 
      calls: "234 calls • 156 completed",
      conversion: "22% conversion",
      interested: "34 interested",
      conversionColor: "text-chart-3"
    },
    {
      name: "Insurance Prospects",
      calls: "567 calls • 0 completed", 
      conversion: "0% conversion",
      interested: "0 interested",
      conversionColor: "text-muted-foreground"
    }
  ];

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-foreground mb-2">Reports</h2>
        <p className="text-muted-foreground">Analyze your campaign performance and call outcomes</p>
      </div>

      {/* Report Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {reportStats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card key={index} className="border border-border">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                    <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                  </div>
                  <Icon className={`w-5 h-5 ${stat.color}`} />
                </div>
                <p className="text-xs text-chart-2 mt-2">{stat.change}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Call Outcomes Chart */}
        <Card className="border border-border">
          <CardHeader>
            <CardTitle>Call Outcomes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {callOutcomes.map((outcome, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 ${outcome.color} rounded-full`}></div>
                    <span className="text-sm text-foreground">{outcome.label}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Progress 
                      value={outcome.percentage} 
                      className="w-20 h-2"
                    />
                    <span className="text-sm font-medium text-foreground w-8">
                      {outcome.percentage}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Campaign Performance */}
        <Card className="border border-border">
          <CardHeader>
            <CardTitle>Campaign Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {campaignPerformance.map((campaign, index) => (
                <div 
                  key={index} 
                  className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                  data-testid={`campaign-performance-${index}`}
                >
                  <div>
                    <p className="font-medium text-foreground">{campaign.name}</p>
                    <p className="text-xs text-muted-foreground">{campaign.calls}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-medium ${campaign.conversionColor}`}>
                      {campaign.conversion}
                    </p>
                    <p className="text-xs text-muted-foreground">{campaign.interested}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
