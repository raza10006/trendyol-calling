import { Phone } from "lucide-react";

export default function Footer() {
  const footerSections = [
    {
      title: "Product",
      links: [
        { label: "Features", href: "#features" },
        { label: "Pricing", href: "#pricing" },
        { label: "API Docs", href: "#docs" },
        { label: "Integrations", href: "#integrations" }
      ]
    },
    {
      title: "Company", 
      links: [
        { label: "About", href: "#about" },
        { label: "Blog", href: "#blog" },
        { label: "Careers", href: "#careers" },
        { label: "Contact", href: "#contact" }
      ]
    },
    {
      title: "Legal",
      links: [
        { label: "Privacy", href: "#privacy" },
        { label: "Terms", href: "#terms" },
        { label: "Security", href: "#security" },
        { label: "GDPR", href: "#gdpr" }
      ]
    }
  ];

  return (
    <footer className="bg-bg border-t border-border">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Logo and description */}
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand">
                <Phone className="h-4 w-4 text-white" />
              </div>
              <span className="text-xl font-bold text-text-primary">VoiceFlow AI</span>
            </div>
            <p className="text-sm text-text-secondary">
              AI-powered sales calling automation that books more meetings and drives revenue growth.
            </p>
          </div>
          
          {/* Footer sections */}
          {footerSections.map((section, index) => (
            <div key={index}>
              <h3 className="text-sm font-semibold text-text-primary mb-4">{section.title}</h3>
              <ul className="space-y-3">
                {section.links.map((link, linkIndex) => (
                  <li key={linkIndex}>
                    <a 
                      href={link.href}
                      className="text-sm text-text-secondary hover:text-text-primary transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        
        {/* Bottom bar */}
        <div className="mt-12 pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center">
          <p className="text-sm text-text-muted">
            © 2024 VoiceFlow AI. All rights reserved.
          </p>
          <div className="flex space-x-6 mt-4 md:mt-0">
            <a href="#twitter" className="text-text-muted hover:text-text-secondary transition-colors">
              Twitter
            </a>
            <a href="#linkedin" className="text-text-muted hover:text-text-secondary transition-colors">
              LinkedIn
            </a>
            <a href="#github" className="text-text-muted hover:text-text-secondary transition-colors">
              GitHub
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}