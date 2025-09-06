import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar, ExternalLink, Save, Copy, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface UserProfile {
  id: string;
  email: string;
  bookingLink: string | null;
}

export default function CalendarBooking() {
  const [bookingLink, setBookingLink] = useState("");
  const [customMessage, setCustomMessage] = useState("Book a consultation call with me");
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch user profile to get current booking link
  const { data: user, isLoading } = useQuery<UserProfile>({
    queryKey: ['/api/user/profile'],
  });

  // Update booking link mutation
  const updateBookingMutation = useMutation({
    mutationFn: async (data: { bookingLink: string }) => {
      const response = await fetch('/api/user/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-secret': 'dev-secret'
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Failed to update booking link');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/profile'] });
      toast({
        title: "Success",
        description: "Booking link updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update booking link",
        variant: "destructive",
      });
    },
  });

  const handleSaveBookingLink = () => {
    if (!bookingLink.trim()) {
      toast({
        title: "Error",
        description: "Please enter a valid booking link",
        variant: "destructive",
      });
      return;
    }
    updateBookingMutation.mutate({ bookingLink: bookingLink.trim() });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({
      title: "Copied!",
      description: "Booking link copied to clipboard",
    });
  };

  const generateBookingMessage = () => {
    const currentLink = user?.bookingLink || bookingLink;
    if (!currentLink) return "";
    
    return `${customMessage}\n\nSchedule here: ${currentLink}`;
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded w-1/4 mb-6"></div>
          <div className="grid gap-6">
            <div className="h-32 bg-muted rounded"></div>
            <div className="h-32 bg-muted rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground mb-2">Calendar Booking</h1>
        <p className="text-muted-foreground">
          Manage your booking link and integrate it with your AI calling campaigns
        </p>
      </div>

      <div className="grid gap-6">
        {/* Booking Link Setup */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Booking Link Setup
            </CardTitle>
            <CardDescription>
              Add your Calendly, Cal.com, or other booking platform link
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="booking-link">Booking Link URL</Label>
              <Input
                id="booking-link"
                placeholder="https://calendly.com/yourname/consultation"
                value={bookingLink || user?.bookingLink || ""}
                onChange={(e) => setBookingLink(e.target.value)}
                data-testid="input-booking-link"
              />
              <p className="text-sm text-muted-foreground">
                Enter your calendar booking link from platforms like Calendly, Cal.com, Acuity, etc.
              </p>
            </div>
            
            <Button 
              onClick={handleSaveBookingLink}
              disabled={updateBookingMutation.isPending}
              className="w-full"
              data-testid="button-save-booking"
            >
              <Save className="w-4 h-4 mr-2" />
              {updateBookingMutation.isPending ? "Saving..." : "Save Booking Link"}
            </Button>
          </CardContent>
        </Card>

        {/* Current Booking Link */}
        {(user?.bookingLink || bookingLink) && (
          <Card>
            <CardHeader>
              <CardTitle>Current Booking Link</CardTitle>
              <CardDescription>
                Your active booking link that will be used in AI campaigns
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                <ExternalLink className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-mono flex-1">
                  {user?.bookingLink || bookingLink}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyToClipboard(user?.bookingLink || bookingLink)}
                  data-testid="button-copy-link"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
              
              <Button
                variant="outline"
                onClick={() => window.open(user?.bookingLink || bookingLink, '_blank')}
                data-testid="button-test-link"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                Test Booking Link
              </Button>
            </CardContent>
          </Card>
        )}

        {/* SMS Message Template */}
        <Card>
          <CardHeader>
            <CardTitle>SMS Follow-up Template</CardTitle>
            <CardDescription>
              Customize the message sent to leads after calls
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="custom-message">Custom Message</Label>
              <Textarea
                id="custom-message"
                placeholder="Thanks for your interest! Let's schedule a time to discuss further."
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                rows={3}
                data-testid="textarea-custom-message"
              />
            </div>
            
            <div className="space-y-2">
              <Label>Complete SMS Message Preview</Label>
              <div className="p-4 bg-muted rounded-lg border-l-4 border-primary">
                <p className="text-sm whitespace-pre-line">
                  {generateBookingMessage() || "Enter a booking link to see preview"}
                </p>
              </div>
            </div>
            
            {generateBookingMessage() && (
              <Button
                variant="outline"
                onClick={() => copyToClipboard(generateBookingMessage())}
                className="w-full"
                data-testid="button-copy-message"
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy SMS Template
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Integration Guide */}
        <Card>
          <CardHeader>
            <CardTitle>How It Works</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center text-primary-foreground text-sm font-bold">1</div>
                <div>
                  <h4 className="font-medium">AI Voice Calls</h4>
                  <p className="text-sm text-muted-foreground">Your AI agent conducts sales calls and identifies interested prospects</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center text-primary-foreground text-sm font-bold">2</div>
                <div>
                  <h4 className="font-medium">Automatic Follow-up</h4>
                  <p className="text-sm text-muted-foreground">Interested leads automatically receive an SMS with your booking link</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center text-primary-foreground text-sm font-bold">3</div>
                <div>
                  <h4 className="font-medium">Schedule Meetings</h4>
                  <p className="text-sm text-muted-foreground">Prospects book directly on your calendar using the integrated booking link</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}