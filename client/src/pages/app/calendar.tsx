import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/api';
import { Calendar, Link2, ExternalLink, Save } from 'lucide-react';

export default function CalendarPage() {
  const [bookingLink, setBookingLink] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch user data
  const { data: user, isLoading } = useQuery({
    queryKey: ['/api/users/me'],
    enabled: true
  });

  // Update booking link mutation
  const updateLinkMutation = useMutation({
    mutationFn: api.updateBookingLink,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/users/me'] });
      toast({
        title: 'Booking link updated',
        description: 'Your calendar integration has been updated successfully',
      });
    },
    onError: (error: any) => {
      toast({
        variant: 'destructive',
        title: 'Update failed',
        description: error.message,
      });
    }
  });

  const handleSaveBookingLink = () => {
    if (!bookingLink.trim()) {
      toast({
        variant: 'destructive',
        title: 'Invalid URL',
        description: 'Please enter a valid booking link',
      });
      return;
    }

    // Basic URL validation
    try {
      new URL(bookingLink);
      updateLinkMutation.mutate(bookingLink);
    } catch {
      toast({
        variant: 'destructive',
        title: 'Invalid URL',
        description: 'Please enter a valid URL starting with https://',
      });
    }
  };

  // Initialize with current booking link
  useState(() => {
    if (user?.booking_link && !bookingLink) {
      setBookingLink(user.booking_link);
    }
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Calendar Integration</h1>
        <p className="text-gray-600">Connect your calendar for seamless meeting booking</p>
      </div>

      {/* Booking Link Setup */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Link2 className="h-5 w-5 mr-2" />
            Booking Link Setup
          </CardTitle>
          <p className="text-sm text-gray-600">
            Add your Calendly, Acuity, or any other booking link that prospects can use to schedule meetings
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Booking URL
            </label>
            <div className="flex space-x-2">
              <Input
                placeholder="https://calendly.com/yourname/meeting"
                value={bookingLink}
                onChange={(e) => setBookingLink(e.target.value)}
                data-testid="input-booking-link"
              />
              <Button 
                onClick={handleSaveBookingLink}
                disabled={updateLinkMutation.isPending}
                data-testid="button-save-booking-link"
              >
                <Save className="h-4 w-4 mr-2" />
                Save
              </Button>
            </div>
          </div>

          {user?.booking_link && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-md">
              <div className="flex items-center justify-between">
                <div className="text-sm text-green-800">
                  ✓ Booking link is configured
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => window.open(user.booking_link, '_blank')}
                  data-testid="button-test-link"
                >
                  <ExternalLink className="h-4 w-4 mr-1" />
                  Test Link
                </Button>
              </div>
              <p className="text-xs text-green-600 mt-1">
                This link will be sent to interested prospects via SMS
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Calendar Preview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="h-5 w-5 mr-2" />
            Calendar Preview
          </CardTitle>
        </CardHeader>
        <CardContent>
          {user?.booking_link ? (
            <div className="border-2 border-gray-200 rounded-lg">
              <iframe
                src={user.booking_link}
                width="100%"
                height="600"
                frameBorder="0"
                title="Calendar Booking"
                className="rounded-lg"
                data-testid="calendar-iframe"
              />
            </div>
          ) : (
            <div className="h-96 bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center">
              <div className="text-center">
                <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No booking link configured</h3>
                <p className="text-gray-600 mb-4">Add your calendar booking link above to see a preview</p>
                <div className="space-y-2 text-sm text-gray-500">
                  <p>• Supports Calendly, Acuity Scheduling, and more</p>
                  <p>• Link will be sent to interested prospects automatically</p>
                  <p>• Test the link before saving to ensure it works</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Usage Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>How It Works</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-3 font-bold">
                1
              </div>
              <h4 className="font-medium mb-2">AI Call Completes</h4>
              <p className="text-sm text-gray-600">When a prospect shows interest during an AI call</p>
            </div>
            <div className="text-center">
              <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-3 font-bold">
                2
              </div>
              <h4 className="font-medium mb-2">SMS Follow-up</h4>
              <p className="text-sm text-gray-600">AI automatically sends SMS with your booking link</p>
            </div>
            <div className="text-center">
              <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-3 font-bold">
                3
              </div>
              <h4 className="font-medium mb-2">Meeting Booked</h4>
              <p className="text-sm text-gray-600">Prospect clicks link and schedules directly with you</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Popular Calendar Platforms */}
      <Card>
        <CardHeader>
          <CardTitle>Popular Calendar Platforms</CardTitle>
          <p className="text-sm text-gray-600">DialFlow.ai works with these booking systems</p>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-4 gap-4">
            <div className="p-4 border rounded-lg text-center hover:bg-gray-50 transition-colors">
              <div className="font-medium mb-1">Calendly</div>
              <p className="text-sm text-gray-500">calendly.com</p>
            </div>
            <div className="p-4 border rounded-lg text-center hover:bg-gray-50 transition-colors">
              <div className="font-medium mb-1">Acuity</div>
              <p className="text-sm text-gray-500">acuityscheduling.com</p>
            </div>
            <div className="p-4 border rounded-lg text-center hover:bg-gray-50 transition-colors">
              <div className="font-medium mb-1">Cal.com</div>
              <p className="text-sm text-gray-500">cal.com</p>
            </div>
            <div className="p-4 border rounded-lg text-center hover:bg-gray-50 transition-colors">
              <div className="font-medium mb-1">Others</div>
              <p className="text-sm text-gray-500">Any booking URL</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}