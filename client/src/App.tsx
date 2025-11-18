import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import MashreqOutboundPage from "@/pages/MashreqOutboundPage";

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Toaster />
      <MashreqOutboundPage />
    </QueryClientProvider>
  );
}

export default App;
