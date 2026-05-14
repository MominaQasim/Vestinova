import { Link } from "wouter";
import { 
  Package, 
  Target, 
  Users, 
  Shield, 
  Zap, 
  TrendingUp,
  Award,
  Globe,
  CheckCircle2,
  ArrowRight,
  Heart,
  Leaf,
  ShoppingBag,
  Recycle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

const teamMembers = [
  {
    name: "Momina Qasim",
    role: "Co-Founder & Backend Developer",
    bio: "Computer Science student specializing in backend development and database management",
    reg: "22021519-078",
  },
  {
    name: "Rafia",
    role: "Co-Founder & Frontend Developer",
    bio: "Computer Science student focusing on UI/UX design and frontend technologies",
    reg: "22021519-169",
  },
 
];

const values = [
  {
    icon: Leaf,
    title: "Sustainability",
    description: "Promoting eco-friendly fashion by encouraging reuse and reducing textile waste in Pakistan.",
  },
  {
    icon: Shield,
    title: "Trust & Safety",
    description: "Verified sellers, secure transactions, and buyer protection to ensure safe shopping experience.",
  },
  {
    icon: Heart,
    title: "Affordability",
    description: "Making designer and premium fashion accessible to everyone at fraction of original prices.",
  },
  {
    icon: Users,
    title: "Community",
    description: "Building a community of fashion lovers who believe in smart, sustainable shopping.",
  },
];

const milestones = [
  { year: "2024", event: "VestiNova project initiated at University of Gujrat" },
  { year: "2024", event: "Developed MERN stack-based platform architecture" },
  { year: "2024", event: "Implemented secure authentication and user management" },
  { year: "2025", event: "Launched product listing and search features" },
  { year: "2025", event: "Added in-app messaging and review system" },
  { year: "2025", event: "Platform ready for deployment" },
];

const stats = [
  { value: "1000+", label: "Fashion Items" },
  { value: "50+", label: "Cities Covered" },
  { value: "8", label: "Categories" },
  { value: "100%", label: "Eco-Friendly" },
];

export default function About() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Hero Section */}
      <section className="relative pt-24 pb-16 md:py-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-secondary/45 via-background to-accent/25" />
        <div className="absolute top-1/4 right-0 w-96 h-96 bg-gradient-to-br from-accent/45 to-secondary/60 rounded-full blur-3xl opacity-30" />
        
        <div className="relative max-w-7xl mx-auto px-4 md:px-6">
          <div className="max-w-3xl mx-auto text-center">
            <Badge variant="secondary" className="mb-6 bg-secondary/60">
              About VestiNova
            </Badge>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
              Reselling Fashion with{" "}
              <span className="text-transparent bg-clip-text bg-primary text-primary-foreground">Style & Purpose</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
              We're revolutionizing the fashion resale market in Pakistan by providing a sustainable, 
              affordable, and stylish platform for buying and selling once-worn fashion items.
            </p>
          </div>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-16 md:py-24 bg-card border-y border-border">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold mb-6">Our Mission</h2>
              <p className="text-muted-foreground leading-relaxed mb-6">
                In Pakistan's fashion-conscious society, many people buy expensive outfits for special occasions 
                but rarely wear them again. VestiNova addresses this by creating a trusted marketplace where 
                these beautiful items find new life.
              </p>
              <p className="text-muted-foreground leading-relaxed mb-6">
                Our MERN stack platform provides secure authentication, easy product listings, real-time messaging, 
                and a review system that ensures safe transactions. We're making sustainable fashion accessible, 
                affordable, and stylish.
              </p>
              <div className="flex flex-wrap gap-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                  <span className="text-sm">Secure Transactions</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                  <span className="text-sm">Verified Sellers</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                  <span className="text-sm">In-App Messaging</span>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              {stats.map((stat, index) => (
                <Card key={index} className="p-6 text-center hover:shadow-lg transition-shadow">
                  <p className="text-4xl font-bold text-transparent bg-clip-text bg-primary text-primary-foreground mb-2">
                    {stat.value}
                  </p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Problem & Solution */}
      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="grid md:grid-cols-2 gap-12">
            <Card className="border-border">
              <CardContent className="p-8">
                <div className="w-12 h-12 rounded-xl bg-secondary/60 flex items-center justify-center mb-4">
                  <Recycle className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-2xl font-bold mb-4">The Problem</h3>
                <ul className="space-y-3 text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>Expensive wedding and party outfits worn only once</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>Social pressure: "Everyone has already seen this dress"</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>Wardrobes full of costly but unused fashion items</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>Financial waste and environmental impact from textile waste</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-border">
              <CardContent className="p-8">
                <div className="w-12 h-12 rounded-xl bg-secondary/60 flex items-center justify-center mb-4">
                  <Target className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-2xl font-bold mb-4">Our Solution</h3>
                <ul className="space-y-3 text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <span>Easy-to-use platform for listing once-worn items</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <span>Secure messaging and verified seller badges</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <span>Affordable designer fashion for budget-conscious shoppers</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <span>Promoting sustainability and reducing textile waste</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-16 md:py-24 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="text-center mb-12">
            <Badge variant="secondary" className="mb-4">Our Values</Badge>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">What We Stand For</h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((value) => (
              <Card key={value.title} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-secondary/70 to-accent/50 flex items-center justify-center mb-4">
                    <value.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">{value.title}</h3>
                  <p className="text-muted-foreground text-sm">{value.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline Section */}
      <section className="py-16 md:py-24">
        <div className="max-w-3xl mx-auto px-4 md:px-6">
          <div className="text-center mb-12">
            <Badge variant="secondary" className="mb-4">Our Journey</Badge>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Project Timeline</h2>
          </div>

          <div className="relative">
            <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary to-foreground/70" />
            <div className="space-y-8">
              {milestones.map((milestone, index) => (
                <div key={index} className="relative flex gap-6 pl-12">
                  <div className="absolute left-2 w-5 h-5 rounded-full bg-primary border-4 border-background" />
                  <div className="flex-1 pb-8">
                    <Badge variant="outline" className="mb-2 border-border">
                      {milestone.year}
                    </Badge>
                    <p className="font-medium">{milestone.event}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-16 md:py-24 bg-gradient-to-br from-secondary/40 to-accent/25">
  <div className="max-w-7xl mx-auto px-4 md:px-6">
    <div className="text-center mb-12">
      <Badge variant="secondary" className="mb-4">Our Team</Badge>
      <h2 className="text-3xl md:text-4xl font-bold mb-4">Meet the Developers</h2>
      <p className="text-muted-foreground max-w-2xl mx-auto">
        Computer Science students from University of Gujrat building a sustainable fashion future
      </p>
    </div>

    <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto justify-center">
      {teamMembers.map((member) => (
        <Card
          key={member.name}
          className="hover:shadow-xl transition-all duration-200 w-full"
        >
          <CardContent className="p-6 text-center">
            <div className="w-20 h-20 rounded-full bg-primary flex items-center justify-center mx-auto mb-4">
              <Users className="h-8 w-8 text-white" />
            </div>
            <h3 className="font-semibold mb-1">{member.name}</h3>
            <p className="text-sm text-transparent bg-clip-text bg-primary text-primary-foreground font-medium mb-1">
              {member.role}
            </p>
            <Badge variant="outline" className="mb-3 text-xs">
              {member.reg}
            </Badge>
            <p className="text-sm text-muted-foreground">{member.bio}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  </div>
</section>


      {/* Technology Stack */}
      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="text-center mb-12">
            <Badge variant="secondary" className="mb-4">Technology</Badge>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Built with MERN Stack</h2>
          </div>

          <div className="grid md:grid-cols-4 gap-6">
            {[
              { name: "MongoDB", desc: "NoSQL Database" },
              { name: "Express.js", desc: "Backend Framework" },
              { name: "React.js", desc: "Frontend Library" },
              { name: "Node.js", desc: "Runtime Environment" }
            ].map((tech) => (
              <Card key={tech.name} className="text-center hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-secondary/70 to-accent/50 flex items-center justify-center mx-auto mb-4">
                    <Zap className="h-8 w-8 text-primary" />
                  </div>
                  <h3 className="font-bold mb-1">{tech.name}</h3>
                  <p className="text-sm text-muted-foreground">{tech.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-primary text-primary-foreground text-white">
        <div className="max-w-3xl mx-auto px-4 md:px-6 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Join the Sustainable Fashion Revolution
          </h2>
          <p className="text-lg mb-8 opacity-90">
            Start buying and selling once-worn fashion today. Save money, reduce waste, and look fabulous!
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/sell">
              <Button size="lg" variant="secondary" className="gap-2 h-12 px-8" data-testid="button-start-selling">
                Start Selling
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
            <Link href="/categories">
              <Button size="lg" variant="outline" className="gap-2 h-12 px-8 bg-transparent text-white border-white hover:bg-white/10">
                Browse Items
                <ShoppingBag className="h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
