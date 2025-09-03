import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Megaphone, Phone, Calendar, Check } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

export default function Overview() {
  const { data: stats = {} } = useQuery({
    queryKey: ["/api/user/stats"],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const statsCards = [
    {
      title: "Total Leads",
      value: (stats as any)?.totalLeads || 0,
      change: "+12% from last month",
      icon: Users,
      color: "text-chart-1",
    },
    {
      title: "Active Campaigns", 
      value: (stats as any)?.activeCampaigns || 0,
      change: `${(stats as any)?.totalCampaigns || 0} total campaigns`,
      icon: Megaphone,
      color: "text-chart-2",
    },
    {
      title: "Calls Today",
      value: 89,
      change: "67% answer rate",
      icon: Phone,
      color: "text-chart-3",
    },
    {
      title: "Meetings Booked",
      value: 23,
      change: "26% conversion rate",
      icon: Calendar,
      color: "text-chart-4",
    },
  ];

  const setupItems = [
    {
      completed: true,
      label: "Phone number allocated",
      value: "+1 (555) 123-4567",
      action: null,
    },
    {
      completed: true,
      label: "Booking link configured",
      value: null,
      action: "Edit",
    },
    {
      completed: false,
      label: "Upload first leads",
      value: null,
      action: "Upload",
    },
  ];

  const activities = [
    {
      text: 'Campaign "Real Estate Outreach" started',
      time: "2 hours ago",
      color: "bg-chart-2",
    },
    {
      text: "147 new leads imported",
      time: "4 hours ago", 
      color: "bg-chart-1",
    },
    {
      text: "Phone number allocated successfully",
      time: "Yesterday",
      color: "bg-chart-3",
    },
  ];

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-foreground mb-2">Welcome back, John</h2>
        <p className="text-muted-foreground">Here's what's happening with your campaigns today.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {statsCards.map((stat, index) => {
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

      {/* Setup Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="border border-border">
          <CardHeader>
            <CardTitle>Quick Setup</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {setupItems.map((item, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                      item.completed 
                        ? "bg-chart-2" 
                        : "border-2 border-border"
                    }`}>
                      {item.completed && <Check className="w-3 h-3 text-white" />}
                    </div>
                    <span className={`text-sm ${
                      item.completed 
                        ? "text-foreground" 
                        : "text-muted-foreground"
                    }`}>
                      {item.label}
                    </span>
                  </div>
                  {item.value && (
                    <span className="text-xs text-muted-foreground">{item.value}</span>
                  )}
                  {item.action && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-xs text-primary hover:underline"
                      data-testid={`button-${item.action.toLowerCase()}`}
                    >
                      {item.action}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {activities.map((activity, index) => (
                <div key={index} className="flex items-start space-x-3">
                  <div className={`w-2 h-2 ${activity.color} rounded-full mt-2`}></div>
                  <div>
                    <p className="text-sm text-foreground">{activity.text}</p>
                    <p className="text-xs text-muted-foreground">{activity.time}</p>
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
