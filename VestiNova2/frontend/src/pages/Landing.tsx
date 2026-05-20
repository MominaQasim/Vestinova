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
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform, type MotionValue } from "framer-motion";

import { campaignAPI, listingAPI } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { cn } from "@/lib/utils";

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
    title: "Party Wear",
    subtitle: "Refined silhouettes and artisanal textures curated for the season.",
    image: "https://static-01.daraz.pk/p/47638d3ae2689cf0b392c25fc966d4b2.jpg",
    bgColor: "from-black/60 via-black/40 to-transparent",
    href: "/categories?sale=discounted",
    buttonLabel: "Shop the Edit",
  },
  {
    id: "featured-2",
    title: "Formal Wear",
    subtitle: "Refined silhouettes and artisanal textures curated for the Formal Events.",
    image: "https://www.beyondeast.com/cdn/shop/files/Shop_3_Piece_Embroidered_Raw_Silk_Suit_Black_for_Women_in_Lahore_Luxury_Formal_Wear_for_Weddings.webp?v=1755499032&width=1350",
    bgColor: "from-black/60 via-black/40 to-transparent",
    href: "/categories?sale=discounted",
    buttonLabel: "Shop the Edit",
  },
  {
    id: "featured-3",
    title: "Summer Signature Edit",
    subtitle: "Refined silhouettes and artisanal textures curated for the Ceremony & reception.",
    image: "https://img.magnific.com/free-photo/fashionable-pale-brunette-long-green-dress-black-jacket-sunglasses-standing-street-daytime-against-wall-light-city-building_197531-24468.jpg?semt=ais_hybrid&w=740&q=80",
    bgColor: "from-black/60 via-black/40 to-transparent",
    href: "/categories?sale=discounted",
    buttonLabel: "Shop the Edit",
  },
  {
    id: "featured-4",
    title: "Heritage Pret Collections",
    subtitle: "Timeless pieces in contemporary cuts for every occasion.",
    image: "https://shamaeelansari.com/cdn/shop/files/DSC01902copy.png?v=1763127362&width=500",
    bgColor: "from-black/55 via-black/35 to-transparent",
    href: "/categories?sale=discounted",
    buttonLabel: "Explore Now",
  },
];

const CATEGORY_SHOWCASE = [
  {
    name: "Bridal Wear",
    image: "https://images.unsplash.com/photo-1519741497674-611481863552?w=900&h=1200&fit=crop",
    tagline: "Ceremony & reception",
  },
  {
    name: "Party Wear",
    image: "https://static-01.daraz.pk/p/47638d3ae2689cf0b392c25fc966d4b2.jpg",
    tagline: "Evening & celebration",
  },
  {
    name: "Formal Wear",
    image: "https://www.beyondeast.com/cdn/shop/files/Shop_3_Piece_Embroidered_Raw_Silk_Suit_Black_for_Women_in_Lahore_Luxury_Formal_Wear_for_Weddings.webp?v=1755499032&width=1350",
    tagline: "Tailored elegance",
  },
  {
    name: "Casual Wear",
    image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=900&h=1200&fit=crop",
    tagline: "Everyday refinement",
  },
] as const;

const CATEGORY_SHOWCASE_ADDITIONAL = [
  {
    name: "Shoes & Footwear",
    image: "https://hockshoes.com/cdn/shop/files/11.webp?v=1757935198&width=533",
    tagline: "Heels, flats & more",
  },
  {
    name: "Accessories",
    image: "https://cdn.shopify.com/s/files/1/2337/7003/files/20260323230447-0bd038c67ebb403d-media_image-1425d2879bf342779bd7b06253b394a6.jpg",
    tagline: "Finishing touches",
  },
  {
    name: "Bags & Clutches",
    image: "https://stylo.pk/cdn/shop/files/P2445248.jpg?v=1777354759&width=600",
    tagline: "Carry in style",
  },
  {
    name: "Jewelry",
    image: "https://www.waseemjewellers.com/cdn/shop/articles/High_Jewellery.jpg?v=1722857092&width=1100",
    tagline: "Statement pieces",
  },
] as const;

interface HeroShowcaseSlide {
  id: string;
  image: string;
  kicker: string;
  title: string;
  subtitle: string;
  buttonLabel: string;
  href: string;
}

const CAROUSEL_INTERVAL_MS = 5600;
const HERO_ROTATING_WORDS = ["Bridal couture", "Party edits", "Formal wear", "Designer bags", "Heirloom pret"];

const HERO_TRUST = [
  { icon: Shield, label: "Verified sellers" },
  { icon: ShoppingBag, label: "Secure checkout" },
  { icon: Truck, label: "Nationwide delivery" },
] as const;

const buildDefaultHeroSlides = (): HeroShowcaseSlide[] => [
  ...fallbackBanners.map((banner) => ({
    id: banner.id,
    image: banner.image,
    kicker: "Editor's Highlight",
    title: banner.title,
    subtitle: banner.subtitle,
    buttonLabel: banner.buttonLabel,
    href: banner.href,
  })),
  ...CATEGORY_SHOWCASE.map((category) => ({
    id: `hero-${category.name}`,
    image: category.image,
    kicker: "Curated edit",
    title: category.name,
    subtitle: category.tagline,
    buttonLabel: "Shop now",
    href: `/categories?category=${encodeURIComponent(category.name)}`,
  })),
];

const bannerToHeroSlide = (banner: BannerAd): HeroShowcaseSlide => ({
  id: banner.id,
  image: banner.image,
  kicker: "Editor's Highlight",
  title: banner.title,
  subtitle: banner.subtitle,
  buttonLabel: banner.buttonLabel,
  href: banner.href,
});

function HeroShowcaseCarousel({
  slides,
  imageY,
  className,
}: {
  slides: HeroShowcaseSlide[];
  imageY: MotionValue<number>;
  className?: string;
}) {
  const [, navigate] = useLocation();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [direction, setDirection] = useState(1);
  const count = slides.length;

  const goTo = (index: number) => {
    if (count === 0) return;
    const next = ((index % count) + count) % count;
    if (next !== active) {
      const forward = next > active || (active === count - 1 && next === 0);
      setDirection(forward ? 1 : -1);
      setActive(next);
    }
  };

  useEffect(() => {
    if (paused || count <= 1) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setActive((prev) => (prev + 1) % count);
    }, CAROUSEL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [paused, count]);

  useEffect(() => {
    if (active >= count && count > 0) setActive(0);
  }, [active, count]);

  const thumbWindow = useMemo(() => {
    if (count === 0) return [];
    if (count <= 5) return slides.map((s, i) => ({ slide: s, index: i }));
    const indices: number[] = [];
    for (let offset = -2; offset <= 2; offset += 1) {
      indices.push(((active + offset) % count + count) % count);
    }
    return indices.map((index) => ({ slide: slides[index], index }));
  }, [slides, active, count]);

  if (count === 0) return null;

  const slide = slides[active];
  const slideLabel = String(active + 1).padStart(2, "0");
  const countLabel = String(count).padStart(2, "0");

  const slideVariants = {
    enter: (d: number) => ({ opacity: 0, scale: 1.04, x: d > 0 ? "4%" : "-4%" }),
    center: { opacity: 1, scale: 1, x: 0 },
    exit: (d: number) => ({ opacity: 0, scale: 1.02, x: d > 0 ? "-3%" : "3%" }),
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.12, duration: 0.75, ease: [0.25, 0.46, 0.45, 1] }}
      className={cn("relative", className)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured edits"
    >
      <div className="editorial-photo group/carousel relative isolate h-full min-h-[280px] overflow-hidden rounded-[1.5rem] ring-1 ring-black/5 dark:ring-white/[0.08] sm:min-h-[320px] lg:min-h-0 lg:rounded-[1.65rem]">
        <AnimatePresence mode="wait" custom={direction} initial={false}>
          <motion.div
            key={slide.id}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.7, ease: [0.33, 1, 0.68, 1] }}
            className="absolute inset-0"
          >
            <motion.div style={{ y: imageY }} className="relative h-[112%] w-full">
              <img
                src={slide.image}
                alt={slide.title}
                className="absolute inset-x-[-4%] top-[-6%] h-[112%] w-[108%] max-w-none object-cover object-[center_20%]"
              />
            </motion.div>
          </motion.div>
        </AnimatePresence>

        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_90%_70%_at_75%_15%,hsl(43_59%_63%/0.18),transparent_55%)]" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0D0F]/92 via-[#0D0D0F]/35 to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0D0D0F]/50 via-transparent to-transparent" />

        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px] bg-white/[0.08]">
          <motion.div
            key={`hero-progress-${active}-${paused}`}
            className="h-full bg-gradient-to-r from-[#E4C88A]/50 via-[#D6B36A] to-[#A67C52]"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={
              paused || count <= 1
                ? { duration: 0 }
                : { duration: CAROUSEL_INTERVAL_MS / 1000, ease: "linear" }
            }
            style={{ transformOrigin: "left" }}
          />
        </div>

        {count > 1 ? (
          <>
            <button
              type="button"
              onClick={() => goTo(active - 1)}
              className="absolute left-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/25 text-white opacity-0 backdrop-blur-xl transition-all duration-300 hover:border-[#D6B36A]/40 hover:bg-black/45 group-hover/carousel:opacity-100 sm:left-4 sm:opacity-100"
              aria-label="Previous slide"
            >
              <ChevronRight className="h-5 w-5 rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => goTo(active + 1)}
              className="absolute right-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/25 text-white opacity-0 backdrop-blur-xl transition-all duration-300 hover:border-[#D6B36A]/40 hover:bg-black/45 group-hover/carousel:opacity-100 sm:right-4 sm:opacity-100"
              aria-label="Next slide"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        ) : null}

        <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col gap-2 p-4 sm:gap-3 sm:p-5 lg:gap-2 lg:p-4">
          <div className="flex flex-col gap-4 lg:hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`hero-copy-${slide.id}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.45 }}
                className="max-w-md text-white"
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-0.5 backdrop-blur-md">
                  <Sparkles className="h-3 w-3 text-[#E4C88A]" />
                  <span className="text-[9px] font-semibold uppercase tracking-[0.24em] text-[#E8DDD0]">{slide.kicker}</span>
                </div>
                <h2 className="brand-serif mt-2 text-xl leading-tight sm:text-2xl">{slide.title}</h2>
                <p className="mt-1.5 line-clamp-2 text-[12px] text-white/78">{slide.subtitle}</p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-3 h-8 rounded-full border border-white/25 bg-[#F6F3EE] px-5 text-[10px] uppercase tracking-[0.16em] text-[#0D0D0F]"
                  onClick={() => navigate(slide.href)}
                >
                  {slide.buttonLabel}
                </Button>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex items-center justify-between gap-3">
            {count > 1 ? (
              <>
                <div className="hidden items-center gap-2 lg:flex">
                  <span className="rounded-full border border-white/15 bg-black/35 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#E8DDD0] backdrop-blur-md">
                    {slide.kicker}
                  </span>
                  <p className="brand-serif text-lg text-white">{slide.title}</p>
                </div>
                <div className="flex items-center gap-2 sm:gap-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/55">
                    <span className="text-[#E4C88A]">{slideLabel}</span>
                    <span className="mx-1.5 text-white/30">/</span>
                    {countLabel}
                  </p>
                  <div className="flex items-center gap-1">
                    {slides.map((item, i) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => goTo(i)}
                        className={cn(
                          "h-1 rounded-full transition-all duration-500",
                          i === active ? "w-6 bg-gradient-to-r from-[#E4C88A] to-[#A67C52]" : "w-1.5 bg-white/30 hover:bg-white/50",
                        )}
                        aria-label={`Go to ${item.title}`}
                        aria-current={i === active ? "true" : undefined}
                      />
                    ))}
                  </div>
                </div>
              </>
            ) : null}
          </div>

          {count > 1 ? (
            <div className="flex gap-1.5 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {thumbWindow.map(({ slide: thumb, index }) => (
                <button
                  key={`${thumb.id}-${index}`}
                  type="button"
                  onClick={() => goTo(index)}
                  className={cn(
                    "relative h-10 w-8 shrink-0 overflow-hidden rounded-md border transition-all duration-300 sm:h-11 sm:w-9",
                    index === active
                      ? "border-[#D6B36A] ring-2 ring-[#D6B36A]/40 ring-offset-1 ring-offset-transparent scale-105"
                      : "border-white/20 opacity-55 hover:opacity-90",
                  )}
                  aria-label={`Preview ${thumb.title}`}
                  aria-current={index === active ? "true" : undefined}
                >
                  <img src={thumb.image} alt="" className="h-full w-full object-cover" />
                  {index === active ? (
                    <span className="absolute inset-0 bg-gradient-to-t from-[#0D0D0F]/60 to-transparent" />
                  ) : null}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </motion.div>
  );
}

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

        <CardContent className={`relative space-y-3 p-5 md:p-6${item.condition ? " pt-7" : ""}`}>
          {item.condition ? (
            <Badge
              variant="secondary"
              className="absolute left-5 top-0 z-30 -translate-y-1/2 rounded-full border border-white/20 bg-[#0D0D0F]/90 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#F6F3EE] shadow-md backdrop-blur-md"
            >
              {conditionLabel(item.condition)}
            </Badge>
          ) : null}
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
  const [heroWordIdx, setHeroWordIdx] = useState(0);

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

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroWordIdx((i) => (i + 1) % HERO_ROTATING_WORDS.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, []);

  const listingCount = useMemo(
    () => categorySections.reduce((sum, s) => sum + s.items.length, 0),
    [categorySections],
  );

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

  const heroSlides = useMemo<HeroShowcaseSlide[]>(() => {
    const fromCampaigns = bannerAds.map(bannerToHeroSlide);
    if (fromCampaigns.length > 0) return fromCampaigns;
    return buildDefaultHeroSlides();
  }, [bannerAds]);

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

      <section ref={heroRef} className="page-with-navbar pb-6 md:pb-8">
        <div className="luxury-container">
          <div className="hero-viewport-fit relative min-h-0">
            <div
              className="pointer-events-none absolute -left-[15%] top-[5%] h-[min(520px,70vw)] w-[min(520px,70vw)] rounded-full bg-[radial-gradient(circle,hsl(43_59%_63%/0.14),transparent_68%)] blur-2xl"
              aria-hidden
            />
            <div
              className="pointer-events-none absolute right-[-8%] bottom-[10%] h-72 w-72 rounded-full bg-brand-warmBeige/30 blur-[100px] dark:bg-[hsl(38_40%_22%/0.4)]"
              aria-hidden
            />

            <div className="relative grid h-full min-h-0 items-start gap-6 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:items-stretch lg:gap-5">
              <motion.div
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, ease: [0.25, 0.46, 0.45, 1] }}
                className="relative flex h-full w-full flex-col"
              >
                <div
                  ref={grainRef}
                  aria-hidden
                  className="luxury-grain pointer-events-none absolute -inset-4 rounded-[2rem] opacity-60"
                  style={{ transitionDuration: "2800ms" }}
                />

                <div className="glass-card relative flex h-full min-h-0 flex-col overflow-hidden rounded-[1.5rem] border border-border/50 p-4 shadow-[var(--shadow-md)] sm:p-5 lg:p-5 xl:rounded-[1.65rem]">
                  <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-[hsl(43_59%_63%/0.1)] blur-2xl" aria-hidden />
                  <div className="pointer-events-none absolute left-0 top-5 h-16 w-[2px] rounded-full bg-gradient-to-b from-[#E4C88A] via-[#D6B36A] to-transparent" aria-hidden />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-[hsl(43_59%_63%/0.25)] bg-[hsl(43_59%_63%/0.08)] px-2.5 py-1">
                      <Sparkles className="h-3 w-3 text-[hsl(43_59%_55%)]" />
                      <span className="text-[9px] font-semibold uppercase tracking-[0.26em] text-foreground">Resale atelier</span>
                    </div>
                    <span className="hidden font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground sm:inline">Est. 2024</span>
                  </div>

                  <div className="mt-3 min-h-[1.25rem] overflow-hidden">
                    <AnimatePresence mode="wait">
                      <motion.p
                        key={HERO_ROTATING_WORDS[heroWordIdx]}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -14 }}
                        transition={{ duration: 0.45 }}
                        className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[hsl(43_59%_48%)] dark:text-[hsl(43_59%_68%)]"
                      >
                        Now featuring — {HERO_ROTATING_WORDS[heroWordIdx]}
                      </motion.p>
                    </AnimatePresence>
                  </div>

                  <h1 className="mt-2 max-w-[13ch] text-balance">
                    <span className="section-title block !text-[1.85rem] !leading-[1.05] sm:!text-[2.15rem] lg:!text-[2.35rem]">
                      Pre-loved
                    </span>
                    <span className="section-title mt-0 block bg-gradient-to-r from-[hsl(43_59%_42%)] via-[hsl(43_59%_55%)] to-[hsl(33_30%_45%)] bg-clip-text !text-[1.85rem] !leading-[1.05] text-transparent sm:!text-[2.15rem] lg:!text-[2.35rem] dark:from-[#E4C88A] dark:via-[#D6B36A] dark:to-[#C9A86A]">
                      silhouettes.
                    </span>
                  </h1>

                  <p className="brand-serif mt-2 text-base italic leading-snug text-muted-foreground lg:text-lg">
                    Curated wardrobes, thoughtfully resold.
                  </p>

                  <p className="mt-2 line-clamp-2 text-[12px] leading-snug text-muted-foreground lg:text-[13px]">
                    Bridal, luxury, footwear & editorial finds — authenticated listings across Pakistan.
                  </p>

                  <div className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-border/50 bg-border/50">
                    {[
                      { value: listingCount > 0 ? `${listingCount}+` : "100+", label: "Live edits" },
                      { value: "16+", label: "Cities" },
                      { value: "100%", label: "Moderated" },
                    ].map((stat) => (
                      <div key={stat.label} className="bg-background/80 px-2 py-2.5 text-center backdrop-blur-md dark:bg-card/50">
                        <p className="brand-serif text-lg leading-none lg:text-xl">{stat.value}</p>
                        <p className="mt-1 text-[8px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{stat.label}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <Link href="/categories" className="sm:flex-1">
                      <Button
                        className="btn-shimmer-hover group relative h-9 w-full overflow-hidden rounded-full text-[10px] uppercase tracking-[0.18em] shadow-[0_12px_32px_-14px_hsla(43,59%,40%,0.4)] sm:h-10"
                      >
                        <span className="flex items-center justify-center gap-2">
                          Shop marketplace
                          <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" />
                        </span>
                      </Button>
                    </Link>
                    <Link href="/sell" className="sm:flex-1">
                      <Button
                        variant="outline"
                        className="h-9 w-full rounded-full border-border/55 bg-background/50 text-[10px] uppercase tracking-[0.16em] backdrop-blur-md hover:border-[hsl(43_59%_63%/0.4)] sm:h-10"
                      >
                        List an artifact
                      </Button>
                    </Link>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border/40 pt-3">
                    {HERO_TRUST.map(({ icon: Icon, label }) => (
                      <div key={label} className="flex items-center gap-1.5 text-[9px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[hsl(43_59%_63%/0.2)] bg-[hsl(43_59%_63%/0.06)]">
                          <Icon className="h-3 w-3 text-[hsl(43_59%_55%)]" />
                        </span>
                        <span className="hidden sm:inline">{label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.15, ease: [0.25, 0.46, 0.45, 1] }}
                className="relative flex h-full min-h-[280px] w-full flex-col sm:min-h-[320px] lg:min-h-0"
              >
                <div className="pointer-events-none absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-[hsl(43_59%_63%/0.15)] to-transparent opacity-80 blur-xl" aria-hidden />
                <div className="relative h-full min-h-[inherit] flex-1">
                  <HeroShowcaseCarousel slides={heroSlides} imageY={imageY} className="h-full" />
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      <section className="pb-16 md:pb-20 pt-8">
        <div className="luxury-container">
          <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between mb-12">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-muted-foreground">Shop by category</p>
              <h2 className="brand-serif mt-2 text-[2.05rem] leading-tight md:text-5xl">Curated wardrobes</h2>
              <p className="mt-4 max-w-lg text-muted-foreground">Browse pre-loved pieces by occasion — from bridal couture to everyday casual.</p>
            </div>
            <Link href="/categories">
              <Button variant="outline" className="rounded-full border-border/65 px-6 text-[10px] uppercase tracking-[0.2em]">
                View all listings
                <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </motion.div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {[...CATEGORY_SHOWCASE, ...CATEGORY_SHOWCASE_ADDITIONAL].map((category, i) => (
              <motion.article
                key={category.name}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-8% 0px" }}
                transition={{ duration: 0.5, delay: i * 0.07, ease: [0.33, 1, 0.68, 1] }}
                className="group editorial-photo relative isolate aspect-[3/4] min-h-[280px] cursor-pointer overflow-hidden sm:min-h-[320px]"
                onClick={() => navigate(`/categories?category=${encodeURIComponent(category.name)}`)}
                role="link"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    navigate(`/categories?category=${encodeURIComponent(category.name)}`);
                  }
                }}
              >
                <img
                  src={category.image}
                  alt={category.name}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.06]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0D0F]/88 via-[#0D0D0F]/25 to-transparent opacity-95" />
                <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100 bg-[radial-gradient(ellipse_at_50%_100%,hsl(43_59%_63%/0.18),transparent_58%)]" />
                <div className="relative flex h-full flex-col justify-end gap-3 p-6 text-[#F6F3EE]">
                  <Badge className="w-fit rounded-full border border-white/25 bg-black/40 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.24em] text-white backdrop-blur-md">
                    Category
                  </Badge>
                  <div>
                    <h3 className="brand-serif text-2xl leading-tight md:text-[1.65rem]">{category.name}</h3>
                    <p className="mt-2 text-[12px] uppercase tracking-[0.18em] text-white/75">{category.tagline}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#D6B36A] opacity-90 transition-all duration-300 group-hover:gap-2.5 group-hover:opacity-100">
                    Shop now
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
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
