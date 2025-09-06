import Navbar from "@/components/marketing/navbar";
import Hero from "@/components/marketing/hero";
import Pricing from "@/components/marketing/pricing";
import Footer from "@/components/marketing/footer";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-bg">
      <Navbar />
      <Hero />
      <Pricing />
      <Footer />
    </div>
  );
}