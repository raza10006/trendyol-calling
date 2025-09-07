import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Phone, Check } from 'lucide-react';

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link href="/" className="flex items-center">
              <Phone className="h-8 w-8 text-blue-600" />
              <span className="ml-2 text-xl font-bold text-gray-900">DialFlow.ai</span>
            </Link>
            <div className="flex items-center space-x-4">
              <Link href="/auth" className="text-gray-600 hover:text-gray-900">
                Sign in
              </Link>
              <Link href="/auth">
                <Button>Start free trial</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Pricing */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Simple, transparent pricing</h1>
          <p className="text-xl text-gray-600">Get started with our free trial - payments coming soon</p>
        </div>

        <Card className="max-w-lg mx-auto">
          <CardHeader className="text-center">
            <Badge variant="secondary" className="mx-auto mb-4 w-fit">Free Trial</Badge>
            <CardTitle className="text-3xl font-bold">$0/month</CardTitle>
            <p className="text-gray-600">Full access to all features</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center">
                <Check className="h-5 w-5 text-green-500 mr-3" />
                <span>20 concurrent calls</span>
              </div>
              <div className="flex items-center">
                <Check className="h-5 w-5 text-green-500 mr-3" />
                <span>Unlimited leads</span>
              </div>
              <div className="flex items-center">
                <Check className="h-5 w-5 text-green-500 mr-3" />
                <span>AI voice agents</span>
              </div>
              <div className="flex items-center">
                <Check className="h-5 w-5 text-green-500 mr-3" />
                <span>SMS follow-up</span>
              </div>
              <div className="flex items-center">
                <Check className="h-5 w-5 text-green-500 mr-3" />
                <span>Real-time analytics</span>
              </div>
              <div className="flex items-center">
                <Check className="h-5 w-5 text-green-500 mr-3" />
                <span>Calendar integration</span>
              </div>
            </div>
            
            <div className="pt-4 border-t">
              <Link href="/auth">
                <Button className="w-full" size="lg">
                  Start free trial
                </Button>
              </Link>
              <p className="text-xs text-center text-gray-500 mt-3">
                No credit card required • Payments coming soon
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="text-center mt-12">
          <p className="text-gray-600 mb-4">Questions? We're here to help.</p>
          <p className="text-sm text-gray-500">
            Full pricing plans with usage-based billing will be available soon.
          </p>
        </div>
      </div>
    </div>
  );
}