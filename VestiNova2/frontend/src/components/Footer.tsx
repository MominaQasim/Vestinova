import { Link } from "wouter";
import { Mail, Phone, MapPin } from "lucide-react";
import { SiFacebook, SiInstagram, SiLinkedin, SiX } from "react-icons/si";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const footerLinks = {
  shop: [
    { label: "Browse Items", href: "/shop" },
    { label: "Categories", href: "/categories" },
    { label: "New Arrivals", href: "/shop?sort=newest" },
    { label: "Best Deals", href: "/shop?sale=discounted" },
  ],
  sell: [
    { label: "Sell Your Item", href: "/sell" },
    { label: "Seller Guide", href: "/about" },
    { label: "Pricing Tips", href: "/about" },
    { label: "Success Stories", href: "/about" },
  ],
  support: [
    { label: "Help Center", href: "/contact" },
    { label: "Contact Us", href: "/contact" },
    { label: "FAQs", href: "/about" },
    { label: "Safety Tips", href: "/about" },
  ],
  company: [
    { label: "About VestiNova", href: "/about" },
    { label: "Our Mission", href: "/about" },
    { label: "Sustainability", href: "/about" },
    { label: "Careers", href: "/about" },
  ],
  legal: [
    { label: "Terms of Service", href: "/about" },
    { label: "Privacy Policy", href: "/about" },
    { label: "Return Policy", href: "/about" },
    { label: "User Guidelines", href: "/about" },
  ],
};

export function Footer() {
  return (
    <footer className="border-t border-border/70 bg-card/70">
      <div className="luxury-container py-14 md:py-20">
        <div className="soft-panel rounded-3xl p-6 md:p-10 mb-10">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground mb-3">Newsletter</p>
              <h3 className="brand-serif text-3xl md:text-4xl">The VestiNova Journal</h3>
              <p className="text-sm text-muted-foreground mt-2">
                Weekly style edits, campaign drops, and private sale previews in your inbox.
              </p>
            </div>
            <div className="lg:col-span-2">
              <div className="flex flex-col gap-3 sm:flex-row">
                <Input
                  type="email"
                  placeholder="Enter your email"
                  className="h-11 flex-1 bg-background"
                  data-testid="input-newsletter-email"
                />
                <Button
                  asChild
                  className="h-11 shrink-0 px-7 uppercase tracking-[0.14em]"
                  data-testid="button-newsletter-subscribe"
                >
                  <a href="mailto:support@vestinova.pk?subject=VestiNova%20Journal%20—%20subscribe">Request invite</a>
                </Button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">We&apos;ll respond from our editorial desk.</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-8 lg:gap-12">
          <div className="lg:col-span-2">
            <Link href="/" className="mb-4 inline-flex items-center gap-2.5">
              <img src="/vestinova-logo.png" alt="VestiNova" className="h-8 w-auto" />
              <p className="brand-serif text-2xl tracking-[0.14em]">VestiNova</p>
            </Link>
            <p className="text-muted-foreground text-sm leading-relaxed mb-6 max-w-sm">
              Pakistan's elevated online destination for buying and selling pre-loved clothing.
              Timeless style, reimagined for modern wardrobes.
            </p>

            <div className="space-y-3 text-sm text-muted-foreground">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4" />
                <span>support@vestinova.pk</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4" />
                <span>+92 300 1234567</span>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4" />
                <span>Gujrat, Punjab, Pakistan</span>
              </div>
            </div>

            <div className="flex items-center gap-2 mt-6">
              <Button asChild variant="ghost" size="icon" data-testid="link-social-facebook">
                <a href="https://www.facebook.com/" target="_blank" rel="noreferrer">
                  <SiFacebook className="h-5 w-5" />
                </a>
              </Button>
              <Button asChild variant="ghost" size="icon" data-testid="link-social-instagram">
                <a href="https://www.instagram.com/" target="_blank" rel="noreferrer">
                  <SiInstagram className="h-5 w-5" />
                </a>
              </Button>
              <Button asChild variant="ghost" size="icon" data-testid="link-social-twitter">
                <a href="https://x.com/" target="_blank" rel="noreferrer">
                  <SiX className="h-5 w-5" />
                </a>
              </Button>
              <Button asChild variant="ghost" size="icon" data-testid="link-social-linkedin">
                <a href="https://www.linkedin.com/" target="_blank" rel="noreferrer">
                  <SiLinkedin className="h-5 w-5" />
                </a>
              </Button>
            </div>
          </div>

          <div>
            <h4 className="font-semibold mb-4 uppercase text-xs tracking-[0.14em]">Shop</h4>
            <ul className="space-y-3">
              {footerLinks.shop.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4 uppercase text-xs tracking-[0.14em]">Sell</h4>
            <ul className="space-y-3">
              {footerLinks.sell.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4 uppercase text-xs tracking-[0.14em]">Support</h4>
            <ul className="space-y-3">
              {footerLinks.support.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4 uppercase text-xs tracking-[0.14em]">Company</h4>
            <ul className="space-y-3">
              {footerLinks.company.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-border mt-12 pt-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-4">
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
              © 2026 VestiNova. All rights reserved.
            </p>
            <div className="flex items-center gap-6">
              {footerLinks.legal.slice(0, 3).map((link) => (
                <Link 
                  key={link.label} 
                  href={link.href}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
          <p className="text-xs text-muted-foreground text-center sm:text-left">
            Developed by Momina Qasim & Rafia | University of Gujrat | Department of Computer Science
          </p>
        </div>
      </div>
    </footer>
  );
}