import { PolishedButton } from "@/components/ui/polished-button";
import { PolishedCard, PolishedCardHeader, PolishedCardContent, PolishedCardTitle } from "@/components/ui/polished-card";
import { Check } from "lucide-react";
import { useLocation } from "wouter";

export default function Pricing() {
  const [, setLocation] = useLocation();

  const handleGetStarted = () => {
    setLocation("/dashboard");
  };

  const features = [
    "Unlimited AI voice calling",
    "Up to 20 concurrent calls",
    "Advanced lead management",
    "SMS automation with booking links",
    "Real-time analytics dashboard",
    "ElevenLabs AI voice integration",
    "Twilio telephony service",
    "CSV lead import/export",
    "Campaign scheduling",
    "24/7 support"
  ];

  return (
    <section id="pricing" className="py-20 bg-bg-muted">
      <div className="mx-auto max-w-4xl px-6 text-center">
        <h2 className="text-3xl md:text-4xl font-semibold text-text-primary mb-4">
          Simple, transparent pricing
        </h2>
        <p className="text-lg text-text-secondary mb-12">
          Everything you need to scale your sales calling operation
        </p>
        
        <div className="flex justify-center">
          <PolishedCard className="max-w-md text-left">
            <PolishedCardHeader className="text-center">
              <PolishedCardTitle className="text-2xl">Professional</PolishedCardTitle>
              <div className="mt-4">
                <span className="text-4xl font-bold text-text-primary">$100</span>
                <span className="text-text-secondary">/month</span>
              </div>
              <p className="mt-2 text-text-secondary">Everything included, unlimited usage</p>
            </PolishedCardHeader>
            
            <PolishedCardContent>
              <PolishedButton 
                variant="primary" 
                className="w-full mb-6" 
                size="lg"
                onClick={handleGetStarted}
                data-testid="button-get-started"
              >
                Get started
              </PolishedButton>
              
              <ul className="space-y-3">
                {features.map((feature, index) => (
                  <li key={index} className="flex items-center text-sm">
                    <Check className="h-4 w-4 text-success mr-3 flex-shrink-0" />
                    <span className="text-text-secondary">{feature}</span>
                  </li>
                ))}
              </ul>
              
              <div className="mt-6 pt-6 border-t border-border">
                <p className="text-xs text-text-muted text-center">
                  30-day money-back guarantee. Cancel anytime.
                </p>
              </div>
            </PolishedCardContent>
          </PolishedCard>
        </div>
      </div>
    </section>
  );
}