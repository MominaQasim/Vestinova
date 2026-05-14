import { useState } from "react";
import { 
  Package, 
  Mail, 
  Phone, 
  MapPin,
  Send,
  MessageSquare,
  Clock,
  CheckCircle2,
  Heart,
  ShoppingBag
} from "lucide-react";
import { SiFacebook, SiInstagram, SiLinkedin, SiX } from "react-icons/si";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

const contactInfo = [
  {
    icon: Mail,
    title: "Email Us",
    details: "support@vestinova.pk",
    subtext: "We'll respond within 24 hours",
  },
  {
    icon: Phone,
    title: "Call Us",
    details: "+92 300 1234567",
    subtext: "Mon-Sat 9am-6pm PST",
  },
  {
    icon: MapPin,
    title: "Visit Us",
    details: "University of Gujrat",
    subtext: "Gujrat, Punjab, Pakistan",
  },
  {
    icon: Clock,
    title: "Working Hours",
    details: "Mon - Sat: 9am - 6pm",
    subtext: "Sunday: Closed",
  },
];

const faqs = [
  {
    q: "How does VestiNova work?",
    a: "VestiNova is a platform where you can list your once-worn fashion items for sale or browse items from other sellers. Simply create an account, list your items, and start selling!",
  },
  {
    q: "Is it free to list items?",
    a: "Yes! Listing items on VestiNova is completely free. We only take a small commission when your item sells.",
  },
  {
    q: "How do I ensure safe transactions?",
    a: "We provide secure in-app messaging, verified seller badges, and buyer/seller ratings to ensure safe transactions. Always communicate through the platform.",
  },
  {
    q: "What categories can I sell?",
    a: "You can sell bridal wear, party dresses, formal wear, casual wear, shoes, accessories, bags, and jewelry - any once-worn fashion items!",
  },
];

export default function Contact() {
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Hero Section */}
      <section className="relative pt-24 pb-16 md:py-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-secondary/45 via-background to-accent/25" />
        <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-gradient-to-br from-accent/45 to-secondary/60 rounded-full blur-3xl opacity-30" />
        
        <div className="relative max-w-7xl mx-auto px-4 md:px-6">
          <div className="max-w-3xl mx-auto text-center">
            <Badge variant="secondary" className="mb-6 bg-secondary/60">
              Contact Us
            </Badge>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
              Get in <span className="text-transparent bg-clip-text bg-primary text-primary-foreground">Touch</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
              Have questions about selling or buying on VestiNova? Need help with your listings? 
              We're here to support your sustainable fashion journey.
            </p>
          </div>
        </div>
      </section>

      {/* Contact Info Cards */}
      <section className="py-16 -mt-8">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {contactInfo.map((info) => (
              <Card key={info.title} className="hover:shadow-lg transition-all duration-200">
                <CardContent className="p-6 text-center">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-secondary/70 to-accent/50 flex items-center justify-center mx-auto mb-4">
                    <info.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-1">{info.title}</h3>
                  <p className="text-primary font-medium mb-1">{info.details}</p>
                  <p className="text-sm text-muted-foreground">{info.subtext}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Form & FAQ */}
      <section className="py-16 md:py-24 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="grid lg:grid-cols-2 gap-12">
            {/* Contact Form */}
            <div>
              <h2 className="text-2xl md:text-3xl font-bold mb-6">Send us a Message</h2>
              
              {formSubmitted ? (
                <Card className="border-border">
                  <CardContent className="p-8 text-center">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-secondary/70 to-accent/50 flex items-center justify-center mx-auto mb-4">
                      <CheckCircle2 className="h-8 w-8 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">Message Sent!</h3>
                    <p className="text-muted-foreground mb-6">
                      Thank you for reaching out to VestiNova. We'll get back to you within 24 hours.
                    </p>
                    <Button 
                      onClick={() => setFormSubmitted(false)} 
                      className="bg-primary text-primary-foreground hover:bg-primary/90"
                      data-testid="button-send-another"
                    >
                      Send Another Message
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="p-6 md:p-8">
                    <div className="space-y-6">
                      <div className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label htmlFor="name">Your Name</Label>
                          <Input
                            id="name"
                            placeholder="Ayesha Khan"
                            className="h-12"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            required
                            data-testid="input-name"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="email">Email Address</Label>
                          <Input
                            id="email"
                            type="email"
                            placeholder="you@example.com"
                            className="h-12"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            required
                            data-testid="input-email"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="subject">Subject</Label>
                        <Select 
                          value={formData.subject} 
                          onValueChange={(v) => setFormData({ ...formData, subject: v })}
                        >
                          <SelectTrigger id="subject" className="h-12" data-testid="select-subject">
                            <SelectValue placeholder="Select a subject" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="general">General Inquiry</SelectItem>
                            <SelectItem value="selling">Selling Question</SelectItem>
                            <SelectItem value="buying">Buying Question</SelectItem>
                            <SelectItem value="technical">Technical Support</SelectItem>
                            <SelectItem value="feedback">Feedback</SelectItem>
                            <SelectItem value="partnership">Partnership</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="message">Message</Label>
                        <Textarea
                          id="message"
                          placeholder="How can we help you with your fashion resale journey?"
                          className="min-h-32 resize-none"
                          value={formData.message}
                          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                          required
                          data-testid="textarea-message"
                        />
                      </div>

                      <Button 
                        onClick={handleSubmit}
                        className="w-full h-12 gap-2 bg-primary text-primary-foreground hover:bg-primary/90" 
                        data-testid="button-submit"
                      >
                        <Send className="h-4 w-4" />
                        Send Message
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Social Links */}
              <div className="mt-8">
                <p className="text-sm text-muted-foreground mb-4">Follow us on social media</p>
                <div className="flex items-center gap-3">
                  <Button variant="outline" size="icon" className="hover:bg-secondary/60" data-testid="link-facebook">
                    <SiFacebook className="h-5 w-5" />
                  </Button>
                  <Button variant="outline" size="icon" className="hover:bg-secondary/60" data-testid="link-instagram">
                    <SiInstagram className="h-5 w-5" />
                  </Button>
                  <Button variant="outline" size="icon" className="hover:bg-secondary/60" data-testid="link-twitter">
                    <SiX className="h-5 w-5" />
                  </Button>
                  <Button variant="outline" size="icon" className="hover:bg-secondary/60" data-testid="link-linkedin">
                    <SiLinkedin className="h-5 w-5" />
                  </Button>
                </div>
              </div>
            </div>

            {/* FAQ Section */}
            <div>
              <h2 className="text-2xl md:text-3xl font-bold mb-6">Frequently Asked Questions</h2>
              <div className="space-y-4">
                {faqs.map((faq, index) => (
                  <Card key={index} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex gap-4">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-secondary/70 to-accent/50 flex items-center justify-center shrink-0">
                          <MessageSquare className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <h4 className="font-semibold mb-2">{faq.q}</h4>
                          <p className="text-muted-foreground text-sm">{faq.a}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Quick Links */}
              <Card className="mt-8 bg-gradient-to-br from-secondary/40 to-accent/25 border-border">
                <CardContent className="p-6">
                  <h3 className="font-semibold mb-4 flex items-center gap-2">
                    <Heart className="h-5 w-5 text-primary" />
                    Quick Links
                  </h3>
                  <div className="space-y-3">
                    <a href="/sell" className="flex items-center gap-2 text-sm hover:text-primary transition-colors">
                      <Package className="h-4 w-4" />
                      Start Selling Your Items
                    </a>
                    <a href="/categories" className="flex items-center gap-2 text-sm hover:text-primary transition-colors">
                      <ShoppingBag className="h-4 w-4" />
                      Browse All Categories
                    </a>
                    <a href="/about" className="flex items-center gap-2 text-sm hover:text-primary transition-colors">
                      <MessageSquare className="h-4 w-4" />
                      Learn About VestiNova
                    </a>
                  </div>
                </CardContent>
              </Card>

              {/* Location Card */}
              <Card className="mt-6">
                <CardContent className="p-0 overflow-hidden rounded-lg">
                  <div className="h-64 bg-gradient-to-br bg-secondary/60 flex items-center justify-center">
                    <div className="text-center">
                      <MapPin className="h-12 w-12 mx-auto mb-3 text-primary" />
                      <p className="font-semibold text-foreground">University of Gujrat</p>
                      <p className="text-sm text-muted-foreground">Gujrat, Punjab</p>
                      <p className="text-sm text-muted-foreground">Pakistan</p>
                      <Badge variant="secondary" className="mt-3">
                        Serving All of Pakistan
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-16 bg-primary text-primary-foreground text-white">
        <div className="max-w-4xl mx-auto px-4 md:px-6 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Ready to Start Your Fashion Journey?
          </h2>
          <p className="text-lg mb-8 opacity-90">
            Join VestiNova today and be part of Pakistan's sustainable fashion revolution
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button size="lg" variant="secondary" className="h-12 px-8">
              Start Selling
            </Button>
            <Button size="lg" variant="outline" className="h-12 px-8 bg-transparent text-white border-white hover:bg-white/10">
              Browse Items
            </Button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
