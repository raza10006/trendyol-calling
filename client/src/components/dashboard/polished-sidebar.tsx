import { PolishedButton } from "@/components/ui/polished-button";
import { ChartPie, Users, Megaphone, PhoneCall, Calendar, ChartBar, Settings, LogOut } from "lucide-react";

interface PolishedSidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export default function PolishedSidebar({ activeTab, onTabChange }: PolishedSidebarProps) {
  const menuItems = [
    { id: "overview", label: "Overview", icon: ChartPie },
    { id: "leads", label: "Leads", icon: Users },
    { id: "campaigns", label: "Campaigns", icon: Megaphone },
    { id: "live", label: "Live Calls", icon: PhoneCall },
    { id: "calendar", label: "Calendar", icon: Calendar },
    { id: "reports", label: "Reports", icon: ChartBar },
  ];

  return (
    <aside className="w-64 bg-bg border-r border-border h-full">
      <nav className="p-4 space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          
          return (
            <PolishedButton
              key={item.id}
              variant={isActive ? "primary" : "ghost"}
              className={`w-full justify-start text-left ${
                isActive ? "" : "text-text-secondary hover:text-text-primary"
              }`}
              onClick={() => onTabChange(item.id)}
              data-testid={`tab-${item.id}`}
            >
              <Icon className="w-4 h-4 mr-3" />
              {item.label}
            </PolishedButton>
          );
        })}
        
        <div className="pt-6 mt-6 border-t border-border space-y-2">
          <PolishedButton
            variant="ghost"
            className="w-full justify-start text-text-secondary hover:text-text-primary"
            data-testid="button-settings"
          >
            <Settings className="w-4 h-4 mr-3" />
            Settings
          </PolishedButton>
          <PolishedButton
            variant="ghost"
            className="w-full justify-start text-text-secondary hover:text-text-primary"
            data-testid="button-signout"
          >
            <LogOut className="w-4 h-4 mr-3" />
            Sign Out
          </PolishedButton>
        </div>
      </nav>
    </aside>
  );
}