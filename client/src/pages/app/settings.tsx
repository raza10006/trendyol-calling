import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/components/auth/auth-provider';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/api';
import { 
  User, 
  Phone, 
  CreditCard, 
  Bell, 
  Shield,
  Settings as SettingsIcon,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

export default function SettingsPage() {
  const [isAllocating, setIsAllocating] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch user data
  const { data: userData, isLoading } = useQuery({
    queryKey: ['/api/users/me'],
    enabled: true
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

  // Cancel subscription mutation
  const cancelMutation = useMutation({
    mutationFn: api.cancelDummySubscription,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/users/me'] });
      toast({
        title: 'Subscription canceled',
        description: data.message || 'Your subscription has been canceled',
      });
    },
    onError: (error: any) => {
      toast({
        variant: 'destructive',
        title: 'Cancellation failed',
        description: error.message,
      });
    }
  });

  // Allocate number mutation
  const allocateNumberMutation = useMutation({
    mutationFn: api.allocateNumber,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/users/me'] });
      toast({
        title: 'Phone number allocated',
        description: `Your new number ${data.phoneNumber} is ready to use`,
      });
    },
    onError: (error: any) => {
      toast({
        variant: 'destructive',
        title: 'Allocation failed',
        description: error.message,
      });
    },
    onSettled: () => {
      setIsAllocating(false);
    }
  });

  const handleAllocateNumber = () => {
    setIsAllocating(true);
    allocateNumberMutation.mutate();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600">Manage your account and system preferences</p>
      </div>

      {/* Subscription Card */}
      <Card className={userData?.is_active_subscriber ? 'border-green-200 bg-green-50' : 'border-blue-200 bg-blue-50'}>
        <CardHeader>
          <CardTitle className="flex items-center">
            <CreditCard className="h-5 w-5 mr-2" />
            Subscription
          </CardTitle>
        </CardHeader>
        <CardContent>
          {userData?.is_active_subscriber ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                  <div>
                    <div className="flex items-center space-x-2">
                      <Badge className="bg-green-100 text-green-800">Active</Badge>
                      <span className="font-medium">Pro ($100/mo)</span>
                    </div>
                    <p className="text-green-700 text-sm">Your subscription is active. Unlimited usage (fair use).</p>
                  </div>
                </div>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => {
                  if (confirm('Cancel your subscription? You will lose access to premium features.')) {
                    cancelMutation.mutate();
                  }
                }}
                disabled={cancelMutation.isPending}
                data-testid="button-cancel-subscription"
              >
                {cancelMutation.isPending ? 'Canceling...' : 'Cancel (dummy)'}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <AlertCircle className="h-8 w-8 text-blue-600" />
                <div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary">Free trial (demo)</Badge>
                  </div>
                  <p className="text-blue-700 text-sm">Activate your subscription to continue using all features.</p>
                </div>
              </div>
              <Button 
                onClick={() => activateMutation.mutate()}
                disabled={activateMutation.isPending}
                data-testid="button-activate-subscription"
              >
                {activateMutation.isPending ? 'Activating...' : 'Activate $100/mo (dummy)'}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Profile Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <User className="h-5 w-5 mr-2" />
              Profile
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <Input 
                value={user?.email || ''} 
                disabled
                data-testid="input-email"
              />
              <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">User ID</label>
              <Input 
                value={user?.id || ''} 
                disabled
                data-testid="input-user-id"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Plan</label>
              <Badge variant="secondary">Free Trial</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Phone Number */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Phone className="h-5 w-5 mr-2" />
              Twilio Phone Number
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {userData?.twilio_phone ? (
              <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-green-900">{userData.twilio_phone}</div>
                    <p className="text-sm text-green-700">Active and ready for campaigns</p>
                  </div>
                  <CheckCircle className="h-5 w-5 text-green-600" />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                  <div className="flex items-center">
                    <AlertCircle className="h-5 w-5 text-yellow-600 mr-2" />
                    <div>
                      <div className="font-medium text-yellow-900">No phone number allocated</div>
                      <p className="text-sm text-yellow-700">You need a phone number to make calls</p>
                    </div>
                  </div>
                </div>
                
                <Button 
                  onClick={handleAllocateNumber}
                  disabled={isAllocating || allocateNumberMutation.isPending}
                  className="w-full"
                  data-testid="button-allocate-number"
                >
                  {isAllocating ? 'Allocating...' : 'Allocate Phone Number'}
                </Button>
                
                <div className="text-sm text-gray-600 space-y-1">
                  <p>• Dedicated number for your campaigns</p>
                  <p>• US phone number included in free trial</p>
                  <p>• Required for making outbound calls</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* System Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <SettingsIcon className="h-5 w-5 mr-2" />
            System Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium mb-2">Timezone</h4>
              <select 
                className="w-full border border-gray-300 rounded-md px-3 py-2"
                data-testid="select-timezone"
              >
                <option value="America/New_York">Eastern Time (ET)</option>
                <option value="America/Chicago">Central Time (CT)</option>
                <option value="America/Denver">Mountain Time (MT)</option>
                <option value="America/Los_Angeles">Pacific Time (PT)</option>
              </select>
              <p className="text-xs text-gray-500 mt-1">Used for calling window calculations</p>
            </div>

            <div>
              <h4 className="font-medium mb-2">Default Agent</h4>
              <Input 
                placeholder="ElevenLabs Agent ID (optional)"
                data-testid="input-default-agent"
              />
              <p className="text-xs text-gray-500 mt-1">Will use system default if not specified</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notification Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Bell className="h-5 w-5 mr-2" />
            Notifications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <label className="flex items-center space-x-3">
              <input 
                type="checkbox" 
                defaultChecked 
                className="rounded border-gray-300"
                data-testid="checkbox-email-campaigns"
              />
              <span>Email notifications for campaign events</span>
            </label>
            
            <label className="flex items-center space-x-3">
              <input 
                type="checkbox" 
                defaultChecked 
                className="rounded border-gray-300"
                data-testid="checkbox-email-errors"
              />
              <span>Email notifications for system errors</span>
            </label>
            
            <label className="flex items-center space-x-3">
              <input 
                type="checkbox" 
                className="rounded border-gray-300"
                data-testid="checkbox-email-weekly"
              />
              <span>Weekly performance summary emails</span>
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Security */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Shield className="h-5 w-5 mr-2" />
            Security
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="p-3 border rounded-lg">
              <div className="font-medium mb-1">Account Security</div>
              <p className="text-sm text-gray-600 mb-3">Managed through Supabase Auth</p>
              <Button variant="outline" size="sm">
                Change Password
              </Button>
            </div>
            
            <div className="p-3 border rounded-lg">
              <div className="font-medium mb-1">API Access</div>
              <p className="text-sm text-gray-600 mb-3">Secure API endpoints with JWT tokens</p>
              <Button variant="outline" size="sm">
                View Tokens
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}