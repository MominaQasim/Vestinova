import { Link, useLocation } from "wouter";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Heart,
  MessageCircle,
  Shield,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

import { campaignAPI, listingAPI } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";

interface ListingCardItem {
  id: string;
  title: string;
  price: number;
  originalPrice?: number;
  image: string;
  sellerName: string;
  city: string;
  brand?: string;
  condition?: string;
  category?: string;
}

const conditionLabel = (raw?: string) => {
  if (!raw) return "";
  const map: Record<string, string> = {
    "like-new": "Like new",
    excellent: "Excellent",
    good: "Good",
    fair: "Fair",
  };
  return map[raw] || raw;
};

interface CategorySection {
  name: string;
  items: ListingCardItem[];
}

interface BannerAd {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  bgColor: string;
  href: string;
  buttonLabel: string;
}

const fallbackBanners: BannerAd[] = [
  {
    id: "featured-1",
    title: "Summer Signature Edit",
    subtitle: "Refined silhouettes and artisanal textures curated for the season.",
    image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1400&h=900&fit=crop",
    bgColor: "from-black/60 via-black/40 to-transparent",
    href: "/categories?sale=discounted",
    buttonLabel: "Shop the Edit",
  },
  {
    id: "featured-2",
    title: "Heritage Pret Collections",
    subtitle: "Timeless pieces in contemporary cuts for every occasion.",
    image: "https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?w=1400&h=900&fit=crop",
    bgColor: "from-black/55 via-black/35 to-transparent",
    href: "/categories?sale=discounted",
    buttonLabel: "Explore Now",
  },
];

const toCampaignImage = (image: string, fallbackImage: string) => {
  if (!image) return fallbackImage;
  if (image.startsWith("http://") || image.startsWith("https://")) return image;
  if (image.startsWith("/uploads/")) return `http://localhost:5000${image}`;
  return image;
};

const ProductCard = ({ item, idx = 0 }: { item: ListingCardItem; idx?: number }) => {
  const [, navigate] = useLocation();
  const [liked, setLiked] = useState(false);

  const discount =
    item.originalPrice && item.originalPrice > item.price
      ? Math.round((1 - item.price / item.originalPrice) * 100)
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: 0.55, delay: Math.min(idx * 0.05, 0.35), ease: [0.25, 0.46, 0.45, 1] }}
    >
      <Card
        className="group relative cursor-pointer overflow-hidden rounded-2xl border border-border/45 bg-card/80 shadow-[var(--shadow-2xs)] transition-[transform,box-shadow,border-color] duration-500 ease-out hover:-translate-y-2 hover:border-[hsl(43_59%_63%/0.28)] hover:shadow-[0_32px_72px_-36px_hsl(0_0%_0%/0.42),0_0_0_1px_hsl(43_59%_63%/0.12)]"
        onClick={() => navigate(`/item/${item.id}`)}
      >
        <div className="relative overflow-hidden rounded-t-2xl bg-muted">
          <div className="aspect-[3/4] w-full overflow-hidden">
            <img
              src={item.image || fallbackBanners[0].image}
              alt={item.title}
              className="h-full w-full object-cover transition-[transform,filter] duration-1000 ease-out group-hover:scale-[1.07]"
            />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/92 via-background/12 to-transparent opacity-95" />
          <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100 bg-[radial-gradient(ellipse_at_50%_0%,hsl(43_59%_63%/0.14),transparent_58%)]" />

          {item.condition ? (
            <Badge
              variant="secondary"
              className="absolute left-3 top-3 z-20 rounded-full border border-white/20 bg-[#0D0D0F]/55 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#F6F3EE] backdrop-blur-md"
            >
              {conditionLabel(item.condition)}
            </Badge>
          ) : null}

          <button
            onClick={(event) => {
              event.stopPropagation();
              setLiked(!liked);
            }}
            type="button"
            className="absolute bottom-4 right-4 flex h-10 w-10 translate-y-1 items-center justify-center rounded-full border border-background/55 bg-background/70 text-foreground backdrop-blur-md opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100 hover:border-brand-gold/40 hover:bg-background/95"
          >
            <Heart className={`h-4 w-4 transition-colors ${liked ? "fill-brand-rose text-brand-rose" : ""}`} />
          </button>
        </div>

        <CardContent className="space-y-3 p-5 md:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {item.brand ? (
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[hsl(43_59%_48%)] dark:text-[hsl(43_59%_68%)]">{item.brand}</p>
              ) : null}
              {item.category ? (
                <p className="mb-1 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">{item.category}</p>
              ) : null}
              {discount > 0 ? (
                <Badge variant="secondary" className="mb-2 rounded-full border border-brand-gold/25 bg-accent/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-foreground backdrop-blur">
                  −{discount}%
                </Badge>
              ) : null}
              <h4 className="brand-serif line-clamp-2 text-xl leading-snug md:text-[1.35rem]">{item.title}</h4>
            </div>
          </div>

          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-2">
            <span className="text-lg font-medium tracking-[0.04em] text-foreground md:text-xl">
              Rs. {Number(item.price).toLocaleString()}
            </span>
            {item.originalPrice ? (
              <span className="text-sm text-muted-foreground line-through">
                Rs. {Number(item.originalPrice).toLocaleString()}
              </span>
            ) : null}
          </div>

          <div className="flex items-end justify-between gap-4 border-t border-border/40 pt-4 text-sm text-muted-foreground">
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-gold/90">Seller</p>
              <p className="truncate text-[13px] font-medium uppercase tracking-[0.12em] text-foreground">{item.sellerName}</p>
              <p className="truncate text-[11px] uppercase tracking-[0.18em]">{item.city}</p>
            </div>
            <Link href={`/item/${item.id}`} onClick={(e) => e.stopPropagation()}>
              <Button
                size="sm"
                variant="outline"
                className="shrink-0 rounded-full border-border/60 px-4 text-[11px] uppercase tracking-[0.14em]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                View
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default function Landing() {
  const [, navigate] = useLocation();
  const heroRef = useRef<HTMLElement | null>(null);
  const grainRef = useRef<HTMLDivElement | null>(null);
  const [loadingListings, setLoadingListings] = useState(true);
  const [categorySections, setCategorySections] = useState<CategorySection[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const imageY = useTransform(scrollYProgress, [0, 1], [0, -48]);

  useEffect(() => {
    let frame = 0;
    const onMove = (e: MouseEvent) => {
      if (!grainRef.current) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const x = (e.clientX / window.innerWidth - 0.5) * 10;
        const y = (e.clientY / window.innerHeight - 0.5) * 10;
        grainRef.current!.style.transform = `translate(${x}px, ${y}px)`;
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  const bannerAds: BannerAd[] =
    campaigns.length > 0
      ? campaigns.map((campaign: any, index: number) => ({
          id: campaign.id || campaign._id || `campaign-${index}`,
          title: campaign.title,
          subtitle: campaign.subtitle,
          image: toCampaignImage(campaign.bannerImage, fallbackBanners[index % fallbackBanners.length].image),
          bgColor: campaign.backgroundGradient || fallbackBanners[index % fallbackBanners.length].bgColor,
          href: `/categories?sale=${encodeURIComponent(campaign.slug)}`,
          buttonLabel: campaign.buttonLabel || "Shop Now",
        }))
      : fallbackBanners;

  useEffect(() => {
    const loadHomepageListings = async () => {
      try {
        setLoadingListings(true);
        const [listingsResponse, campaignsResponse] = await Promise.all([
          listingAPI.getListings({ limit: 120, sort: "newest" }),
          campaignAPI.getActiveCampaigns(),
        ]);

        const listings = Array.isArray(listingsResponse.listings) ? listingsResponse.listings : [];
        const activeCampaigns = Array.isArray(campaignsResponse.campaigns) ? campaignsResponse.campaigns : [];
        setCampaigns(activeCampaigns);

        const grouped = new Map<string, ListingCardItem[]>();
        listings.forEach((listing: any) => {
          const key = listing.category || "Other";
          if (!grouped.has(key)) grouped.set(key, []);
          grouped.get(key)?.push({
            id: listing.id || listing._id,
            title: listing.title,
            price: listing.price,
            originalPrice: listing.originalPrice,
            image: listing.images?.[0]?.url ? `http://localhost:5000${listing.images[0].url}` : "",
            sellerName: listing.sellerSnapshot?.name || "Seller",
            city: listing.city,
            brand: listing.brand || "",
            condition: listing.condition || "",
            category: listing.category || "",
          });
        });

        const sections: CategorySection[] = Array.from(grouped.entries())
          .map(([name, items]) => ({ name, items: items.slice(0, 4) }))
          .filter((section) => section.items.length > 0)
          .slice(0, 6);

        setCategorySections(sections);
      } catch (error) {
        console.error("Failed to load homepage listings", error);
        setCampaigns([]);
        setCategorySections([]);
      } finally {
        setLoadingListings(false);
      }
    };

    loadHomepageListings();
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-28 -z-10 h-[680px] bg-[radial-gradient(circle_at_18%_-8%,hsl(var(--brand-gold)/0.09),transparent_52%),radial-gradient(circle_at_92%_5%,hsl(210_10%_18%/0.45),transparent_46%)]"
      />
      <Header />

      <section ref={heroRef} className="page-with-navbar pb-16 md:pb-20">
        <div className="luxury-container">
          <div className="relative grid gap-10 lg:gap-16 lg:grid-cols-[1.12fr_minmax(0,0.88fr)] items-center">
            <div className="absolute -left-[20%] -top-[38%] h-[460px] w-[460px] rounded-full bg-brand-warmBeige/25 blur-[130px] dark:bg-[hsl(38_40%_22%/0.35)]" aria-hidden />

            <div className="relative">
              <div
                ref={grainRef}
                aria-hidden
                className="luxury-grain pointer-events-none absolute -inset-6 rounded-[36px] transition-transform ease-out"
                style={{ transitionDuration: "2800ms" }}
              />

              <motion.div initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.25, 0.46, 0.45, 1] }}>
                <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-border/50 bg-secondary/55 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground backdrop-blur-xl">
                  <Badge variant="secondary" className="rounded-full border-transparent bg-transparent px-2 py-0 text-[10px] tracking-[0.22em] text-foreground">
                    Curated
                  </Badge>
                  <span className="h-px w-6 bg-border" />
                  <span>Pakistan resale</span>
                </div>

                <h1 className="section-title mt-10 max-w-[22ch] text-balance !text-[2.75rem] tracking-tighter md:!text-5xl lg:!text-[3.85rem] lg:leading-[1.02]">
                  Pre-loved silhouettes.<span className="mt-4 block font-light italic text-[0.5em] leading-snug text-muted-foreground md:mt-5">Curated wardrobes, thoughtfully resold.</span>
                </h1>

                <p className="mt-10 max-w-xl text-[15px] leading-[1.75] text-muted-foreground md:text-lg">
                  Bridal, luxury, footwear, handbags, and editorial finds — authenticated listings, considerate sellers, effortless discovery.
                </p>

                <div className="mt-12 flex flex-wrap gap-4">
                  <Link href="/categories">
                    <Button
                      variant="default"
                      size="lg"
                      className="group relative overflow-hidden rounded-full px-9 text-[11px] uppercase tracking-[0.2em] md:h-12"
                    >
                      <span className="flex items-center gap-2 transition-transform duration-500 group-hover:translate-x-px">
                        Shop Marketplace
                        <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" />
                      </span>
                    </Button>
                  </Link>
                  <Link href="/sell">
                    <Button
                      variant="outline"
                      size="lg"
                      className="rounded-full border-border/60 bg-background/40 px-9 text-[11px] uppercase tracking-[0.2em] backdrop-blur-xl md:h-12 hover:border-[hsl(var(--brand-gold)/0.35)]"
                    >
                      List an Artifact
                    </Button>
                  </Link>
                </div>

                <div className="mt-16 grid gap-4 sm:grid-cols-3">
                  {["Verified Sellers", "Secure Checkout", "Nationwide Delivery"].map((point, i) => (
                    <motion.div
                      key={point}
                      initial={{ opacity: 0, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.08 }}
                      className="rounded-2xl border border-border/45 bg-background/55 p-4 text-sm shadow-[var(--shadow-2xs)] backdrop-blur-xl dark:bg-card/40"
                    >
                      <CheckCircle2 className="mb-3 h-4 w-4 text-brand-gold" />
                      <p className="text-[13px] font-medium">{point}</p>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </div>

            <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12, duration: 0.75, ease: [0.25, 0.46, 0.45, 1] }} className="relative">
              <div className="editorial-photo relative isolate min-h-[420px] overflow-hidden lg:min-h-[520px]">
                <motion.div style={{ y: imageY }} className="relative h-[110%] w-full origin-center">
                  <img
                    src={bannerAds[0]?.image || fallbackBanners[0].image}
                    alt="Fashion hero"
                    className="absolute inset-x-[-6%] top-[-5%] h-[115%] w-[112%] max-w-none object-cover"
                  />
                </motion.div>
                <div className="absolute inset-0 bg-gradient-to-br from-[hsl(43_59%_63%/0.12)] via-transparent to-[#0D0D0F]/50 mix-blend-multiply dark:opacity-90" />

                <div className="absolute inset-x-8 bottom-8 rounded-2xl border border-white/15 bg-black/50 p-6 text-white shadow-[0_36px_90px_-48px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
                  <p className="text-[10px] uppercase tracking-[0.32em] text-[#E8DDD0]/90">Editor&apos;s Highlight</p>
                  <p className="brand-serif mt-3 text-[1.95rem] leading-tight">{bannerAds[0]?.title || fallbackBanners[0].title}</p>
                  <p className="mt-3 text-[14px] text-white/82">{bannerAds[0]?.subtitle || fallbackBanners[0].subtitle}</p>
                  <Button
                    variant="secondary"
                    className="mt-6 rounded-full border border-white/20 bg-[#F6F3EE] px-6 text-[11px] uppercase tracking-[0.16em] text-brand-charcoal hover:bg-[#E8DDD0]"
                    onClick={() => navigate(bannerAds[0]?.href || fallbackBanners[0].href)}
                  >
                    {bannerAds[0]?.buttonLabel || "Enter Edit"}
                  </Button>
                </div>
              </div>
              <motion.div animate={{ y: [-4, 4, -4] }} transition={{ repeat: Infinity, duration: 7, ease: "easeInOut" }} className="pointer-events-none absolute -right-4 top-24 hidden xl:block rounded-full border border-border/40 bg-background/80 px-6 py-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-foreground shadow-[var(--shadow-sm)] backdrop-blur-xl dark:bg-card/70 dark:text-brand-gold">
                New season rotation
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="pb-16 md:pb-20 pt-8">
        <div className="luxury-container">
          <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between mb-12">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-muted-foreground">Campaign Journal</p>
              <h2 className="brand-serif mt-2 text-[2.05rem] leading-tight md:text-5xl">Featured Stories</h2>
              <p className="mt-4 max-w-lg text-muted-foreground">Limited edits and seasonal wardrobes from trusted sellers nationwide.</p>
            </div>
            <Link href="/categories">
              <Button variant="outline" className="rounded-full border-border/65 px-6 text-[10px] uppercase tracking-[0.2em]">
                Explore Full Archive
                <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </motion.div>

          <div className="grid gap-6 lg:gap-10 sm:grid-cols-2">
            {bannerAds.slice(0, 2).map((ad, i) => (
              <motion.article
                key={ad.id}
                initial={{ opacity: 0, y: 26 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-10% 0px" }}
                transition={{ duration: 0.55, delay: i * 0.06 }}
                className="group editorial-photo relative isolate min-h-[260px] cursor-pointer overflow-hidden sm:min-h-[300px]"
                onClick={() => navigate(ad.href)}
              >
                <img src={ad.image} alt={ad.title} className="absolute inset-0 h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.04]" />
                <div className={`absolute inset-0 bg-gradient-to-r ${ad.bgColor} opacity-95`} />
                <div className="relative flex h-full flex-col justify-end gap-4 p-7 text-white">
                  <Badge className="w-fit rounded-full border border-white/35 bg-black/35 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.28em] text-white backdrop-blur-lg">
                    Special Drop
                  </Badge>
                  <div>
                    <h3 className="brand-serif text-[1.95rem] leading-tight md:text-[2.35rem]">{ad.title}</h3>
                    <p className="mt-3 max-w-xl text-[14px] text-white/86">{ad.subtitle}</p>
                  </div>
                  <ChevronRight className="absolute right-8 top-10 h-5 w-5 text-white opacity-65 transition-opacity group-hover:opacity-100 rotate-[-40deg]" />
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {loadingListings ? (
        <section className="pb-24">
          <div className="luxury-container">
            <div className="mb-14 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <Skeleton className="h-4 w-40" />
                <Skeleton className="mt-6 h-10 w-[min(100%,460px)]" />
              </div>
              <Skeleton className="h-10 w-32 rounded-full self-start md:self-auto" />
            </div>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={`sk-${i}`} className="space-y-5">
                  <Skeleton className="aspect-[3/4] w-full" />
                  <Skeleton className="h-6 w-[70%]" />
                  <Skeleton className="h-5 w-[40%]" />
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : categorySections.length > 0 ? (
        categorySections.map((category, categoryIndex) => (
          <section
            key={category.name}
            className={`py-12 md:py-14 ${categoryIndex % 2 === 0 ? "bg-transparent" : "bg-muted/30"}`}
          >
            <div className="luxury-container">
              <div className="flex items-end justify-between mb-7 gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-2">New In</p>
                  <h2 className="brand-serif text-3xl md:text-4xl">{category.name}</h2>
                </div>
                <Link href={`/categories?category=${encodeURIComponent(category.name)}`}>
                  <Button variant="ghost" className="uppercase tracking-[0.12em] text-xs gap-1">
                    Show More
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {category.items.map((item, i) => (
                  <ProductCard key={item.id} item={item} idx={i} />
                ))}
              </div>
            </div>
          </section>
        ))
      ) : (
        <section className="py-14">
          <div className="luxury-container text-center">
            <h3 className="brand-serif text-3xl mb-2">No approved listings yet</h3>
            <p className="text-muted-foreground mb-4">Listings will appear here after admin approval.</p>
            <Link href="/sell">
              <Button className="uppercase tracking-[0.12em]">Post an Item</Button>
            </Link>
          </div>
        </section>
      )}

      <section className="pb-24">
        <div className="luxury-container">
          <div className="soft-panel relative overflow-hidden rounded-[2rem] p-10 md:p-14">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_82%_-10%,hsl(var(--brand-gold)/0.16),transparent_55%),radial-gradient(circle_at_3%_100%,hsl(var(--brand-olive)/0.12),transparent_45%)]" />
            <div className="relative grid md:grid-cols-3 gap-10 lg:gap-12">
              {[
                {
                  icon: Sparkles,
                  title: "Curated Quality",
                  desc: "Every listing is reviewed for presentation and condition before going live.",
                },
                {
                  icon: Shield,
                  title: "Trusted Transactions",
                  desc: "Transparent seller profiles, secure checkout, and dependable order tracking.",
                },
                {
                  icon: Truck,
                  title: "Nationwide Reach",
                  desc: "Ship and shop from major cities to smaller towns with reliable logistics.",
                },
              ].map((feature) => (
                <motion.div key={feature.title} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.45 }}>
                <Card className="rounded-3xl border border-border/55 bg-background/70 shadow-[var(--shadow-2xs)] backdrop-blur">
                  <CardContent className="space-y-4 p-7">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border/50 bg-accent/50 text-brand-charcoal shadow-inner dark:bg-card/80 dark:text-brand-gold">
                      <feature.icon className="h-[20px] w-[20px] text-brand-bronze dark:text-brand-gold" />
                    </div>
                    <h3 className="brand-serif text-2xl leading-tight">{feature.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{feature.desc}</p>
                  </CardContent>
                </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-4 mb-24 md:mx-8 lg:mx-12 overflow-hidden rounded-[2rem] border border-white/10 bg-[#0D0D0F] px-6 py-20 text-[#F6F3EE] shadow-[0_52px_120px_-72px_rgba(0,0,0,0.85)] md:rounded-[2.5rem] md:py-24">
        <div className="luxury-container relative text-center">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(214,179,106,0.12),transparent_55%)]" />
          <ShoppingBag className="relative mx-auto mb-6 h-8 w-8 text-brand-gold" />
          <h2 className="brand-serif relative text-balance text-4xl md:text-[3.15rem] lg:text-[3.35rem] leading-[1.08]">Elevate resale into a curated ritual.</h2>
          <p className="relative mx-auto mt-5 max-w-2xl text-[15px] leading-relaxed text-[#E8DDD0]/88 md:text-lg">
            Join discerning buyers & sellers exchanging designer, bridal, and everyday luxury without compromise.
          </p>
          <Link href="/login">
            <Button variant="secondary" className="relative mt-10 rounded-full border border-white/15 bg-[#F6F3EE] px-12 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#0D0D0F] shadow-lg hover:bg-[#E8DDD0]">
              Begin Your Journey
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
