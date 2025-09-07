import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/components/auth/auth-provider';
import { ArrowRight, Phone, MessageSquare, Calendar, BarChart3 } from 'lucide-react';
import Footer from '@/components/marketing/footer';

export default function HomePage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const handleCTAClick = () => {
    if (user) {
      setLocation('/app/overview');
    } else {
      setLocation('/auth');
    }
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
            <div className="hidden md:flex items-center space-x-8">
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

      {/* Hero */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16">
        <div className="text-center">
          <h1 className="text-4xl sm:text-6xl font-bold text-gray-900 mb-6">
            AI-powered calling that <br />
            <span className="text-blue-600">books your meetings.</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            Upload leads, run campaigns, auto-SMS booking links. Scale your sales outreach with AI voice agents that sound human and convert prospects into booked meetings.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              size="lg" 
              className="text-lg px-8" 
              onClick={handleCTAClick}
              data-testid="cta-start-trial"
            >
              {user ? 'Go to app' : 'Start free trial'}
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button 
              variant="outline" 
              size="lg" 
              className="text-lg px-8"
              onClick={handleCTAClick}
              data-testid="cta-live-demo"
            >
              {user ? 'Go to app' : 'See live demo'}
            </Button>
          </div>
        </div>

        {/* Features */}
        <div className="mt-20 grid md:grid-cols-4 gap-8">
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <Phone className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">AI Voice Calls</h3>
            <p className="text-gray-600">Human-like AI agents that engage prospects in natural conversations</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <MessageSquare className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Smart Follow-up</h3>
            <p className="text-gray-600">Auto-send SMS with booking links after successful conversations</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <Calendar className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Meeting Booking</h3>
            <p className="text-gray-600">Integrate with your calendar for seamless meeting scheduling</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <BarChart3 className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Real-time Analytics</h3>
            <p className="text-gray-600">Track call outcomes, conversion rates, and campaign performance</p>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}