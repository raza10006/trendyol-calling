import { useState } from "react";
import PolishedTopbar from "@/components/dashboard/polished-topbar";
import PolishedSidebar from "@/components/dashboard/polished-sidebar";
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
    <div className="min-h-screen bg-bg flex">
      <PolishedSidebar activeTab={activeTab} onTabChange={setActiveTab} />
      
      <div className="flex-1 flex flex-col">
        <PolishedTopbar />
        
        {/* Main Content */}
        <main className="flex-1 max-w-7xl mx-auto px-6 py-8 w-full">
          {renderActiveTab()}
        </main>
      </div>
    </div>
  );
}
