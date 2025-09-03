import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Eye, Clock, CheckCircle } from "lucide-react";

export default function LiveCalls() {
  // Mock data for active calls
  const activeCalls = [
    {
      id: "1",
      leadName: "Sarah Johnson",
      campaign: "Real Estate Outreach",
      phone: "+1 (555) 123-4567",
      duration: "2:34",
      status: "Live",
      isLive: true
    },
    {
      id: "2", 
      leadName: "Michael Chen",
      campaign: "Solar Sales Follow-up",
      phone: "+1 (555) 987-6543", 
      duration: "0:45",
      status: "Ringing",
      isLive: false
    }
  ];

  // Mock data for call queue
  const callQueue = [
    {
      id: "1",
      leadName: "Lisa Rodriguez",
      campaign: "Real Estate Outreach",
      status: "Next up"
    },
    {
      id: "2",
      leadName: "David Kim", 
      campaign: "Solar Sales Follow-up",
      status: "In queue"
    },
    {
      id: "3",
      leadName: "Jennifer Smith",
      campaign: "Real Estate Outreach", 
      status: "In queue"
    }
  ];

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-foreground mb-2">Live Calls</h2>
        <p className="text-muted-foreground">Monitor active calls and queue status in real-time</p>
      </div>

      {/* Live Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="border border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Calls</p>
                <p className="text-3xl font-bold text-chart-2">7</p>
              </div>
              <div className="w-3 h-3 bg-chart-2 rounded-full animate-pulse"></div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">of 20 max concurrent</p>
          </CardContent>
        </Card>
        
        <Card className="border border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Queue</p>
                <p className="text-3xl font-bold text-chart-3">23</p>
              </div>
              <Clock className="w-5 h-5 text-chart-3" />
            </div>
            <p className="text-xs text-muted-foreground mt-2">pending calls</p>
          </CardContent>
        </Card>
        
        <Card className="border border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Completed Today</p>
                <p className="text-3xl font-bold text-chart-1">89</p>
              </div>
              <CheckCircle className="w-5 h-5 text-chart-1" />
            </div>
            <p className="text-xs text-muted-foreground mt-2">67% answer rate</p>
          </CardContent>
        </Card>
      </div>

      {/* Active Calls Table */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Active Calls</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lead</TableHead>
                <TableHead>Campaign</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activeCalls.map((call) => (
                <TableRow key={call.id}>
                  <TableCell>
                    <p className="font-medium text-foreground">{call.leadName}</p>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{call.campaign}</TableCell>
                  <TableCell className="text-foreground">{call.phone}</TableCell>
                  <TableCell className="text-foreground">{call.duration}</TableCell>
                  <TableCell>
                    <Badge 
                      className={call.isLive 
                        ? "bg-chart-2/10 text-chart-2 flex items-center w-fit" 
                        : "bg-chart-3/10 text-chart-3"
                      }
                    >
                      {call.isLive && (
                        <div className="w-2 h-2 bg-chart-2 rounded-full mr-2 animate-pulse"></div>
                      )}
                      {call.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      data-testid={`button-view-call-${call.id}`}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Call Queue */}
      <Card>
        <CardHeader>
          <CardTitle>Call Queue</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {callQueue.map((item, index) => (
              <div 
                key={item.id} 
                className="flex items-center justify-between py-2"
                data-testid={`queue-item-${item.id}`}
              >
                <div className="flex items-center space-x-3">
                  <div className={`w-2 h-2 rounded-full ${
                    index === 0 ? "bg-chart-3" : "bg-muted"
                  }`}></div>
                  <span className="text-sm text-foreground">
                    {item.leadName} - {item.campaign}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">{item.status}</span>
              </div>
            ))}
            <div className="mt-4 pt-4 border-t border-border">
              <p className="text-xs text-muted-foreground">+20 more in queue</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
