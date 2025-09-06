import { useState } from "react";
import Sidebar from "@/components/dashboard/sidebar";
import Overview from "@/components/dashboard/overview";
import Leads from "@/components/dashboard/leads";
import Campaigns from "@/components/dashboard/campaigns";
import LiveCalls from "@/components/dashboard/live-calls";
import CalendarBooking from "@/components/dashboard/calendar-booking";
import Reports from "@/components/dashboard/reports";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("overview");

  const renderActiveTab = () => {
    switch (activeTab) {
      case "overview":
        return <Overview />;
      case "leads":
        return <Leads />;
      case "campaigns":
        return <Campaigns />;
      case "live":
        return <LiveCalls />;
      case "calendar":
        return <CalendarBooking />;
      case "reports":
        return <Reports />;
      default:
        return <Overview />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      
      <div className="ml-64">
        {/* Header */}
        <header className="bg-card border-b border-border h-16 flex items-center justify-between px-6">
          <div>
            <h1 className="text-xl font-semibold text-foreground">Dashboard</h1>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-sm">
              <div className="w-2 h-2 bg-chart-2 rounded-full"></div>
              <span className="text-muted-foreground">Active Subscription</span>
            </div>
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-primary-foreground">JD</span>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main>
          {renderActiveTab()}
        </main>
      </div>
    </div>
  );
}
