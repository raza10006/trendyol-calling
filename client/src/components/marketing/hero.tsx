import { PolishedButton } from "@/components/ui/polished-button";
import { PolishedCard, PolishedCardHeader, PolishedCardContent, PolishedCardTitle } from "@/components/ui/polished-card";
import { Phone, Zap, Target } from "lucide-react";
import { useLocation } from "wouter";

export default function Hero() {
  const [, setLocation] = useLocation();

  const handleStartTrial = () => {
    setLocation("/dashboard");
  };

  const valueProps = [
    {
      icon: Phone,
      title: "AI Voice Calling",
      description: "Advanced AI agents conduct natural sales conversations at scale"
    },
    {
      icon: Zap,
      title: "Instant Follow-up",
      description: "Automatic SMS with booking links sent to interested prospects"
    },
    {
      icon: Target,
      title: "Higher Conversion",
      description: "Turn cold leads into booked meetings with 24/7 automation"
    }
  ];

  return (
    <section className="relative overflow-hidden">
      {/* Background gradient */}
      <div className="pointer-events-none absolute inset-x-0 -top-40 -z-10 h-80 bg-gradient-to-b from-brand/10 to-transparent blur-3xl" />
      
      <div className="mx-auto max-w-6xl px-6 py-20 text-center">
        <h1 className="text-4xl md:text-6xl font-semibold tracking-tight text-text-primary">
          Book more meetings with an AI caller.
        </h1>
        <p className="mt-4 text-lg text-text-secondary max-w-2xl mx-auto">
          Upload leads, run campaigns, auto-SMS Calendly links. Unlimited at $100/mo.
        </p>
        
        <div className="mt-8 flex items-center justify-center gap-3">
          <PolishedButton 
            variant="primary" 
            size="lg"
            onClick={handleStartTrial}
            data-testid="button-start-trial-hero"
          >
            Start free trial
          </PolishedButton>
          <PolishedButton variant="secondary" size="lg" data-testid="button-demo">
            See live demo
          </PolishedButton>
        </div>
        
        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
          {valueProps.map((prop, index) => {
            const Icon = prop.icon;
            return (
              <PolishedCard key={index} hover className="text-left">
                <PolishedCardHeader>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-soft mb-3">
                    <Icon className="h-5 w-5 text-brand" />
                  </div>
                  <PolishedCardTitle>{prop.title}</PolishedCardTitle>
                </PolishedCardHeader>
                <PolishedCardContent>
                  <p className="text-text-secondary">{prop.description}</p>
                </PolishedCardContent>
              </PolishedCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}