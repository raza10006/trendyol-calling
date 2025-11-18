import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/components/auth/auth-provider";
import { ProtectedRoute } from "@/components/layout/protected-route";
import AppLayout from "@/components/layout/app-layout";

// Marketing pages
import HomePage from "@/pages/marketing/home";
import PricingPage from "@/pages/marketing/pricing";
import AuthPage from "@/pages/auth/auth";

// App pages  
import OverviewPage from "@/pages/app/overview";
import LeadsPage from "@/pages/app/leads";
import CampaignsPage from "@/pages/app/campaigns";
import CallHistoryPage from "@/pages/app/call-history";
import ResultsPage from "@/pages/app/results";
import CalendarPage from "@/pages/app/calendar";
import SettingsPage from "@/pages/app/settings";

import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      {/* Marketing routes */}
      <Route path="/" component={HomePage} />
      <Route path="/pricing" component={PricingPage} />
      <Route path="/auth" component={AuthPage} />
      
      {/* Protected app routes */}
      <Route path="/app/overview">
        <ProtectedRoute>
          <AppLayout>
            <OverviewPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/app/leads">
        <ProtectedRoute>
          <AppLayout>
            <LeadsPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/app/campaigns">
        <ProtectedRoute>
          <AppLayout>
            <CampaignsPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/app/results">
        <ProtectedRoute>
          <AppLayout>
            <ResultsPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/app/calendar">
        <ProtectedRoute>
          <AppLayout>
            <CalendarPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/app/settings">
        <ProtectedRoute>
          <AppLayout>
            <SettingsPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/app/call-history">
        <ProtectedRoute>
          <AppLayout>
            <CallHistoryPage />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      {/* 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Toaster />
          <Router />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
