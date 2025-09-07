import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/components/auth/auth-provider';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/api';
import { Phone, Check, ArrowRight, Loader2 } from 'lucide-react';
import Footer from '@/components/marketing/footer';

export default function PricingPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch user data if authenticated
  const { data: userData } = useQuery({
    queryKey: ['/api/users/me'],
    enabled: !!user,
  });

  // Activate subscription mutation
  const activateMutation = useMutation({
    mutationFn: api.activateDummySubscription,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/users/me'] });
      toast({
        title: 'Subscription activated!',
        description: data.message || 'Your subscription is now active',
      });
    },
    onError: (error: any) => {
      toast({
        variant: 'destructive',
        title: 'Activation failed',
        description: error.message,
      });
    }
  });

  const handleCTAClick = () => {
    if (!user) {
      // Not authenticated - go to sign up
      setLocation('/auth');
    } else if (!userData?.is_active_subscriber) {
      // Authenticated but not subscribed - activate dummy
      activateMutation.mutate();
    } else {
      // Already subscribed - go to settings
      setLocation('/app/settings');
    }
  };

  const getCTAText = () => {
    if (!user) return 'Start free trial';
    if (!userData?.is_active_subscriber) return 'Activate $100/mo (dummy)';
    return 'Manage subscription';
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Navigation */}
      <nav className="border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link href="/" className="flex items-center">
              <Phone className="h-8 w-8 text-blue-600" />
              <span className="ml-2 text-xl font-bold text-gray-900">DialFlow.ai</span>
            </Link>
            <div className="flex items-center space-x-4">
              <Link href="/pricing" className="text-gray-600 hover:text-gray-900">
                Pricing
              </Link>
              <a href="#" className="text-gray-600 hover:text-gray-900">
                Docs
              </a>
              {user ? (
                <Link href="/app/overview">
                  <Button>Go to app</Button>
                </Link>
              ) : (
                <>
                  <Link href="/auth" className="text-gray-600 hover:text-gray-900">
                    Sign in
                  </Link>
                  <Link href="/auth">
                    <Button>Start free trial</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="flex-1">
        {/* Pricing */}
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">Simple, transparent pricing</h1>
            <p className="text-xl text-gray-600">Professional AI calling for your business</p>
          </div>

          <Card className="max-w-lg mx-auto shadow-lg">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold mb-2">Pro</CardTitle>
              <div className="flex items-baseline justify-center mb-4">
                <span className="text-5xl font-bold text-gray-900">$100</span>
                <span className="text-xl text-gray-500 ml-2">/month</span>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center">
                  <Check className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Unlimited outbound calls (fair use)</span>
                </div>
                <div className="flex items-center">
                  <Check className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>AI agent with real-time conversations</span>
                </div>
                <div className="flex items-center">
                  <Check className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>SMS follow-up (Calendly link)</span>
                </div>
                <div className="flex items-center">
                  <Check className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Lead storage & campaigns</span>
                </div>
                <div className="flex items-center">
                  <Check className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Basic analytics & transcripts</span>
                </div>
                <div className="flex items-center">
                  <Check className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Cancel anytime</span>
                </div>
              </div>
              
              <div className="pt-4 border-t">
                <Button 
                  className="w-full" 
                  size="lg"
                  onClick={handleCTAClick}
                  disabled={activateMutation.isPending}
                  data-testid="pricing-cta-button"
                >
                  {activateMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      {getCTAText()}
                      {!user && <ArrowRight className="ml-2 h-4 w-4" />}
                    </>
                  )}
                </Button>
                <p className="text-xs text-center text-gray-500 mt-3">
                  Payments temporarily in demo mode. Full billing via Payoneer coming soon.
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="text-center mt-12">
            <p className="text-gray-600 mb-4">Questions? We're here to help.</p>
            <div className="space-y-2 text-sm text-gray-500">
              <p>• AI-powered conversations that sound natural</p>
              <p>• Automatic SMS with your booking link for interested prospects</p>
              <p>• Real-time campaign management and analytics</p>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}