import { PolishedButton } from "@/components/ui/polished-button";
import { Phone } from "lucide-react";
import { useLocation } from "wouter";

export default function Navbar() {
  const [, setLocation] = useLocation();

  const handleStartTrial = () => {
    setLocation("/dashboard");
  };

  return (
    <nav className="sticky top-0 z-40 border-b border-border bg-bg/80 backdrop-blur supports-[backdrop-filter]:bg-bg/60">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand">
              <Phone className="h-4 w-4 text-white" />
            </div>
            <span className="text-xl font-bold text-text-primary">VoiceFlow AI</span>
          </div>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center space-x-8">
            <a href="#pricing" className="text-text-secondary hover:text-text-primary transition-colors">
              Pricing
            </a>
            <a href="#docs" className="text-text-secondary hover:text-text-primary transition-colors">
              Docs
            </a>
            <a href="#signin" className="text-text-secondary hover:text-text-primary transition-colors">
              Sign in
            </a>
          </div>

          {/* CTA */}
          <div className="flex items-center space-x-3">
            <PolishedButton 
              variant="primary" 
              onClick={handleStartTrial}
              data-testid="button-start-trial"
            >
              Start free trial
            </PolishedButton>
          </div>
        </div>
      </div>
    </nav>
  );
}