import { PolishedInput } from "@/components/ui/polished-input";
import { PolishedButton } from "@/components/ui/polished-button";
import { PolishedBadge } from "@/components/ui/polished-badge";
import { Phone, Search, User, Settings, LogOut } from "lucide-react";

export default function PolishedTopbar() {
  return (
    <header className="border-b border-border bg-bg h-16 flex items-center justify-between px-6">
      {/* Left side - Logo */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand">
            <Phone className="h-4 w-4 text-white" />
          </div>
          <span className="text-xl font-bold text-text-primary">VoiceFlow AI</span>
        </div>
      </div>

      {/* Center - Search */}
      <div className="flex-1 max-w-md mx-8">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <PolishedInput 
            placeholder="Search leads, campaigns..." 
            className="pl-10"
            data-testid="input-search"
          />
        </div>
      </div>

      {/* Right side - User menu */}
      <div className="flex items-center space-x-4">
        <PolishedBadge variant="success">
          Active Plan
        </PolishedBadge>
        
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-brand rounded-full flex items-center justify-center">
            <User className="w-4 h-4 text-white" />
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-medium text-text-primary">John Doe</p>
            <p className="text-xs text-text-muted">john@example.com</p>
          </div>
        </div>
      </div>
    </header>
  );
}