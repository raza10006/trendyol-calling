import { Phone, ChartPie, Users, Megaphone, PhoneCall, ChartBar, Calendar, Settings, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export default function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  const menuItems = [
    { id: "overview", label: "Overview", icon: ChartPie },
    { id: "leads", label: "Leads", icon: Users },
    { id: "campaigns", label: "Campaigns", icon: Megaphone },
    { id: "live", label: "Live Calls", icon: PhoneCall },
    { id: "calendar", label: "Calendar Booking", icon: Calendar },
    { id: "reports", label: "Reports", icon: ChartBar },
  ];

  return (
    <div className="fixed inset-y-0 left-0 w-64 bg-card border-r border-border">
      <div className="flex items-center h-16 px-6 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Phone className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="text-lg font-bold text-foreground">VoiceFlow AI</span>
        </div>
      </div>
      
      <nav className="mt-6">
        <div className="px-3">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            
            return (
              <Button
                key={item.id}
                variant="ghost"
                className={`w-full justify-start mb-1 ${
                  isActive 
                    ? "text-primary bg-primary/10" 
                    : "text-muted-foreground hover:text-foreground hover:bg-accent"
                }`}
                onClick={() => onTabChange(item.id)}
                data-testid={`tab-${item.id}`}
              >
                <Icon className="w-4 h-4 mr-3" />
                {item.label}
              </Button>
            );
          })}
        </div>
        
        <div className="mt-8 px-3">
          <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Account
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start mt-1 text-muted-foreground hover:text-foreground hover:bg-accent"
            data-testid="button-settings"
          >
            <Settings className="w-4 h-4 mr-3" />
            Settings
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-start mt-1 text-muted-foreground hover:text-foreground hover:bg-accent"
            data-testid="button-signout"
          >
            <LogOut className="w-4 h-4 mr-3" />
            Sign Out
          </Button>
        </div>
      </nav>
    </div>
  );
}
