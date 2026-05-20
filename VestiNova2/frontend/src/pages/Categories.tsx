import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import {
  Heart,
  MessageCircle,
  Search,
  SlidersHorizontal,
  Grid3x3,
  List,
  Package,
  MapPin,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { campaignAPI, listingAPI } from "@/lib/api";

const toCampaignImage = (image: string, fallbackImage: string) => {
  if (!image) return fallbackImage;
  if (image.startsWith("http://") || image.startsWith("https://")) return image;
  if (image.startsWith("/uploads/")) return `http://localhost:5000${image}`;
  return image;
};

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

const getDiscount = (item: any) => {
  const originalPrice = Number(item.originalPrice || 0);
  const price = Number(item.price || 0);

  if (!originalPrice || originalPrice <= price) {
    return 0;
  }

  return Math.round((1 - price / originalPrice) * 100);
};

const ProductCard = ({ item, idx = 0, view }: { item: any; idx?: number; view: "grid" | "list" }) => {
  const [, navigate] = useLocation();
  const [liked, setLiked] = useState(false);
  const discount =
    item.originalPrice && item.originalPrice > item.price
      ? Math.round((1 - item.price / item.originalPrice) * 100)
      : 0;

  const isList = view === "list";

  if (isList) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: Math.min(idx * 0.04, 0.3) }}
        className="pb-8"
      >
        <Card
          className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-border/45 bg-card/80 shadow-[var(--shadow-2xs)] transition-[transform,box-shadow,border-color] duration-500 ease-out hover:-translate-y-1 hover:border-[hsl(43_59%_63%/0.28)] sm:flex-row sm:items-stretch"
          onClick={() => navigate(`/item/${item.id}`)}
        >
          <div className="relative w-full shrink-0 overflow-hidden bg-muted sm:w-72 sm:rounded-l-2xl">
            <img src={item.image} alt={item.title} className="h-56 w-full object-cover sm:h-[300px]" />
          </div>
          <CardContent className="relative flex flex-1 flex-col justify-between space-y-3 p-5 sm:p-8">
            {item.condition ? (
              <Badge className="absolute left-5 top-0 z-30 -translate-y-1/2 rounded-full border border-white/20 bg-[#0D0D0F] px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#F6F3EE] shadow-md">
                {conditionLabel(item.condition)}
              </Badge>
            ) : null}
            <div>
              {item.brand ? <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[hsl(43_59%_48%)]">{item.brand}</p> : null}
              {item.category ? <p className="mb-1 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{item.category}</p> : null}
              {discount > 0 ? (
                <Badge className="mb-2 rounded-full border border-brand-gold/35 bg-[#0D0D0F] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F6F3EE]">
                  −{discount}% off
                </Badge>
              ) : null}
              <h4 className="brand-serif text-2xl leading-snug">{item.title}</h4>
            </div>
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-xl font-medium">Rs. {Number(item.price).toLocaleString()}</span>
              {item.originalPrice ? (
                <span className="text-sm text-muted-foreground line-through">Rs. {Number(item.originalPrice).toLocaleString()}</span>
              ) : null}
            </div>
            <div className="flex items-end justify-between gap-4 border-t border-border/40 pt-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-gold/90">Seller</p>
                <p className="text-[13px] font-medium uppercase tracking-[0.12em]">{item.sellerName}</p>
                <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{item.city}</p>
              </div>
              <Link href={`/item/${item.id}`} onClick={(e) => e.stopPropagation()}>
                <Button size="sm" variant="outline" className="rounded-full px-4 text-[11px] uppercase tracking-[0.14em]">
                  <MessageCircle className="h-3.5 w-3.5" />
                  View
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 26 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: Math.min(idx * 0.05, 0.35), ease: [0.25, 0.46, 0.45, 1] }}
    >
      <Card
        className="group relative cursor-pointer overflow-hidden rounded-2xl border border-border/45 bg-card/80 shadow-[var(--shadow-2xs)] transition-[transform,box-shadow,border-color] duration-500 ease-out hover:-translate-y-2 hover:border-[hsl(43_59%_63%/0.28)] hover:shadow-[0_32px_72px_-36px_hsl(0_0%_0%/0.42),0_0_0_1px_hsl(43_59%_63%/0.12)]"
        onClick={() => navigate(`/item/${item.id}`)}
      >
        <div className="relative overflow-hidden rounded-t-2xl bg-muted">
          <div className="aspect-[3/4] w-full overflow-hidden sm:aspect-[3/4]">
            <img
              src={item.image}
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
            <Heart className={cn("h-4 w-4 transition-colors", liked && "fill-brand-rose text-brand-rose")} />
          </button>
        </div>

        <CardContent className={cn("relative space-y-3 p-4 sm:p-5 md:p-6", item.condition ? "pt-7" : "")}>
          {item.condition ? (
            <Badge
              variant="secondary"
              className="absolute left-4 top-0 z-30 -translate-y-1/2 rounded-full border border-white/20 bg-[#0D0D0F] px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#F6F3EE] shadow-md backdrop-blur-md sm:left-5"
            >
              {conditionLabel(item.condition)}
            </Badge>
          ) : null}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {item.brand ? (
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[hsl(43_59%_48%)] dark:text-[hsl(43_59%_68%)]">
                  {item.brand}
                </p>
              ) : null}
              {item.category ? (
                <p className="mb-1 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">{item.category}</p>
              ) : null}
              {discount > 0 ? (
                <Badge
                  variant="secondary"
                  className="mb-2 rounded-full border border-brand-gold/35 bg-[#0D0D0F] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F6F3EE] shadow-sm"
                >
                  −{discount}% off
                </Badge>
              ) : null}
              <h4 className="brand-serif line-clamp-2 text-base leading-snug sm:text-xl md:text-[1.35rem]">{item.title}</h4>
            </div>
          </div>

          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-2">
            <span className="text-base font-medium tracking-[0.04em] text-foreground sm:text-lg md:text-xl">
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
                className="hidden shrink-0 rounded-full border-border/60 px-4 text-[11px] uppercase tracking-[0.14em] sm:inline-flex"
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

export default function CategoriesPage() {
  const [location, navigate] = useLocation();
  const [rawListings, setRawListings] = useState<any[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [cityInput, setCityInput] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedSale, setSelectedSale] = useState<string>("all");
  const [sortBy, setSortBy] = useState("newest");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const clearSaleFilter = () => {
    setSelectedSale("all");
    setSelectedCategory("all");
    navigate("/categories");
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const categoryFromQuery = params.get("category");
    const saleFromQuery = params.get("sale");
    const cityFromQuery = params.get("city");

    if (categoryFromQuery) {
      setSelectedCategory(categoryFromQuery);
    }

    if (saleFromQuery) {
      setSelectedSale(saleFromQuery);
    } else {
      setSelectedSale("all");
    }

    if (params.has("city")) {
      const city = (params.get("city") || "").trim();
      setCityInput(city);
      setCityFilter(city);
    }
  }, [location]);

  useEffect(() => {
    const loadListings = async () => {
      try {
        setLoading(true);
        const listingsParams: Parameters<typeof listingAPI.getListings>[0] = {
          limit: 100,
          sort: "newest",
        };
        if (cityFilter.trim()) {
          listingsParams.city = cityFilter.trim();
        }

        const [listingsResponse, campaignsResponse] = await Promise.all([
          listingAPI.getListings(listingsParams),
          campaignAPI.getActiveCampaigns(),
        ]);

        if (listingsResponse.success && Array.isArray(listingsResponse.listings)) {
          setRawListings(listingsResponse.listings);
        } else {
          setRawListings([]);
        }

        const activeCampaigns = (campaignsResponse as any).campaigns;
        if (campaignsResponse.success && Array.isArray(activeCampaigns)) {
          setCampaigns(
            activeCampaigns.map((campaign: any, index: number) => ({
              ...campaign,
              image: toCampaignImage(
                campaign.bannerImage,
                [
                  "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1600&h=900&fit=crop",
                  "https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=1600&h=900&fit=crop",
                  "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1600&h=900&fit=crop",
                ][index % 3]
              ),
            }))
          );
        } else {
          setCampaigns([]);
        }
      } catch (error) {
        console.error("Failed to load listings", error);
        setRawListings([]);
        setCampaigns([]);
      } finally {
        setLoading(false);
      }
    };

    loadListings();
  }, [cityFilter]);

  const applyCityFilter = () => {
    const next = cityInput.trim();
    setCityFilter(next);
    const params = new URLSearchParams(window.location.search);
    if (next) {
      params.set("city", next);
    } else {
      params.delete("city");
    }
    const query = params.toString();
    navigate(query ? `/categories?${query}` : "/categories");
  };

  const clearCityFilter = () => {
    setCityInput("");
    setCityFilter("");
    const params = new URLSearchParams(window.location.search);
    params.delete("city");
    const query = params.toString();
    navigate(query ? `/categories?${query}` : "/categories");
  };

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    rawListings.forEach((l) => counts.set(l.category, (counts.get(l.category) || 0) + 1));
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [rawListings]);

  const selectedCampaign = selectedSale === "all"
    ? null
    : campaigns.find((campaign) => campaign.slug === selectedSale) || (selectedSale === "discounted" ? {
        title: "Sale Collection",
        subtitle: "Explore every item currently marked down by sellers.",
        buttonLabel: "Shop Sale Items",
        backgroundGradient: "from-foreground via-primary to-accent",
        image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1600&h=900&fit=crop",
        categoryFilters: [],
        minDiscount: 0,
      } : null);

  const filteredItems = useMemo(() => {
    let items = rawListings.filter((item) => {
      const matchesCategory = selectedCategory === "all" || item.category === selectedCategory;
      const matchesSearch = (item.title || "").toLowerCase().includes(searchQuery.toLowerCase());
      const discount = getDiscount(item);
      const isExplicitCampaignItem = !!selectedCampaign && item.campaignSnapshot?.slug === selectedCampaign.slug;
      const matchesCampaign = !selectedCampaign
        ? true
        : selectedSale === "discounted"
          ? discount > 0
          : isExplicitCampaignItem || (
              discount >= Number(selectedCampaign.minDiscount || 0) && (
                !Array.isArray(selectedCampaign.categoryFilters) ||
                selectedCampaign.categoryFilters.length === 0 ||
                selectedCampaign.categoryFilters.includes(item.category)
              )
            );
      return matchesCategory && matchesSearch && matchesCampaign;
    });

    items = [...items].sort((a, b) => {
      if (selectedCampaign) {
        const discountDelta = getDiscount(b) - getDiscount(a);
        if (discountDelta !== 0) {
          return discountDelta;
        }
      }

      if (sortBy === "price-low") return (a.price || 0) - (b.price || 0);
      if (sortBy === "price-high") return (b.price || 0) - (a.price || 0);
      if (sortBy === "oldest") return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return items.map((item) => ({
      id: item.id || item._id,
      title: item.title,
      image: item.images?.[0]?.url ? `http://localhost:5000${item.images[0].url}` : "",
      sellerName: item.sellerSnapshot?.name || "Seller",
      city: item.city,
      price: item.price,
      originalPrice: item.originalPrice,
      category: item.category,
      brand: item.brand || "",
      condition: item.condition || "",
    }));
  }, [rawListings, searchQuery, selectedCategory, sortBy, selectedCampaign, selectedSale]);

  const pill = (active: boolean) =>
    cn(
      "h-9 shrink-0 rounded-full px-4 text-[10px] font-semibold uppercase tracking-[0.14em] whitespace-nowrap transition-all duration-300 sm:h-10 sm:px-5 sm:text-[11px]",
      active
        ? "!border-[hsl(43_59%_63%/0.45)] !bg-gradient-to-br !from-[#E4C88A] !via-[#D6B36A] !to-[#A67C52] !text-[#0D0D0F] shadow-[0_8px_28px_-10px_hsla(43,59%,45%,0.4)]"
        : "border-border/55 bg-background/70 text-muted-foreground hover:border-[hsl(43_59%_63%/0.28)] hover:bg-background hover:text-foreground",
    );

  const hasActiveFilters =
    selectedCategory !== "all" || selectedSale !== "all" || !!cityFilter || !!searchQuery;

  const filtersMarkup = (
    <>
      <Button
        variant="outline"
        className={pill(selectedCategory === "all")}
        onClick={() => {
          setSelectedCategory("all");
          navigate("/categories");
        }}
      >
        All ({rawListings.length})
      </Button>
      {selectedSale !== "all" && (
        <Button variant="outline" className={pill(true)} onClick={() => navigate(`/categories?sale=${encodeURIComponent(selectedSale)}`)}>
          {selectedCampaign?.buttonLabel || "Sale Items"}
        </Button>
      )}
      {campaigns.map((campaign) => (
        <Button
          key={campaign.slug}
          variant="outline"
          className={pill(selectedSale === campaign.slug)}
          onClick={() => {
            setSelectedSale(campaign.slug);
            navigate(`/categories?sale=${encodeURIComponent(campaign.slug)}`);
          }}
        >
          {campaign.title}
        </Button>
      ))}
      <Button
        variant="outline"
        className={pill(selectedSale === "discounted")}
        onClick={() => {
          setSelectedSale("discounted");
          navigate("/categories?sale=discounted");
        }}
      >
        Sale Items
      </Button>
      {categories.map((category) => (
        <Button
          key={category.name}
          variant="outline"
          className={pill(selectedCategory === category.name)}
          onClick={() => {
            setSelectedCategory(category.name);
            navigate(`/categories?category=${encodeURIComponent(category.name)}`);
          }}
        >
          {category.name} ({category.count})
        </Button>
      ))}
    </>
  );

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-background">
      <Header />

      <section className="page-with-navbar border-b border-border/40 pb-12">
        <div className="luxury-container pt-10">
          <div className="mb-14 flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-muted-foreground">Marketplace archives</p>
              <h1 className="section-title mt-4 text-[2.85rem] leading-none md:text-6xl">
                Curated <span className="text-muted-foreground">approved</span> listings
              </h1>
              <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
                {selectedCampaign
                  ? selectedCampaign.subtitle
                  : "Second-hand runway, bridals, tailoring, sneakers, handbags â€” thoughtfully moderated for trust."}
              </p>
            </div>
            <div className="flex flex-wrap gap-4 text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
              <Badge variant="secondary" className="rounded-full border border-border/50 px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-foreground backdrop-blur">
                {filteredItems.length} active pieces
              </Badge>
              <Badge variant="outline" className="rounded-full border-border/65 px-5 py-2 text-[11px] font-semibold tracking-[0.24em] text-muted-foreground">
                Nationwide coverage
              </Badge>
            </div>
          </div>

          {selectedCampaign && (
            <Card className="mb-14 overflow-hidden rounded-[2rem] border border-border/55 bg-card/90 shadow-[var(--shadow-sm)] backdrop-blur">
              <CardContent className="p-0">
                <div className="grid min-h-[280px] lg:grid-cols-[1.28fr_minmax(0,0.8fr)]">
                  <div className="relative min-h-[260px] lg:min-h-[340px]">
                    <img
                      src={selectedCampaign.image || "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1600&h=900&fit=crop"}
                      alt={selectedCampaign.title}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <div className={`absolute inset-0 bg-gradient-to-br ${selectedCampaign.backgroundGradient} opacity-95`} />
                    <div className="relative z-10 flex h-full flex-col justify-end gap-4 p-7 text-brand-ivory md:p-10">
                      <Badge className="w-fit rounded-full border border-white/35 bg-black/38 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.28em] text-white backdrop-blur-lg">
                        Active Campaign
                      </Badge>
                      <h2 className="brand-serif text-[2rem] leading-tight md:text-[3.15rem]">{selectedCampaign.title}</h2>
                      <p className="max-w-2xl text-[15px] text-white/90 md:text-lg">{selectedCampaign.subtitle}</p>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between gap-8 border-border/55 bg-muted/25 p-7 text-foreground md:p-10">
                    <div className="space-y-4">
                      <p className="text-[10px] uppercase tracking-[0.32em] text-muted-foreground">Campaign details</p>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {filteredItems.length} curated items referencing this storyline.
                      </p>
                      <div className="space-y-2 text-sm leading-relaxed">
                        <p>
                          <span className="font-medium text-foreground">Minimum discount:</span> {selectedCampaign.minDiscount || 0}%
                        </p>
                        <p>
                          <span className="font-medium text-foreground">Categories:</span>{" "}
                          {Array.isArray(selectedCampaign.categoryFilters) && selectedCampaign.categoryFilters.length > 0
                            ? selectedCampaign.categoryFilters.join(", ")
                            : "Every category"}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <Button className="rounded-full px-8 text-[11px] uppercase tracking-[0.16em]" onClick={clearSaleFilter}>
                        View All Pieces
                      </Button>
                      <Button variant="outline" className="rounded-full px-8 text-[11px] uppercase tracking-[0.16em]" onClick={clearSaleFilter}>
                        Clear Narrative Filter
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="glass-card mx-auto mb-14 max-w-3xl rounded-[1.75rem] border border-border/50 p-1.5 shadow-[var(--shadow-md)] dark:border-white/[0.07] dark:bg-[hsl(210_7%_10%/0.35)]">
            <div className="relative rounded-[1.35rem] bg-background/30 dark:bg-white/[0.03]">
              <Search className="pointer-events-none absolute left-5 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-[hsl(43_59%_55%)] opacity-90 dark:text-[hsl(43_59%_68%)]" />
              <Input
                placeholder="Search designers, palettes, textiles..."
                className="h-[3.35rem] rounded-[1.35rem] border-0 bg-transparent pl-12 pr-5 text-[15px] shadow-none transition-[box-shadow] duration-300 focus-visible:ring-2 focus-visible:ring-[hsl(43_59%_63%/0.4)] focus-visible:ring-offset-0"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="pb-24">
        <div className="luxury-container w-full space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="glass-card space-y-5 rounded-[1.75rem] border border-border/50 p-4 shadow-[var(--shadow-md)] sm:p-6"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-muted-foreground">Browse the edit</p>
                <p className="brand-serif mt-1 text-xl sm:text-2xl">Filter by aisle & city</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <div className="relative min-w-[10rem] flex-1 sm:max-w-[220px]">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(43_59%_55%)]" />
                  <Input
                    placeholder="City (e.g. Lahore)"
                    value={cityInput}
                    onChange={(e) => setCityInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") applyCityFilter();
                    }}
                    className="h-10 rounded-full border-border/55 bg-background/90 pl-9 pr-9 text-sm"
                  />
                  {cityInput ? (
                    <button
                      type="button"
                      onClick={clearCityFilter}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
                      aria-label="Clear city"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 shrink-0 rounded-full px-4 text-[10px] uppercase tracking-[0.14em]"
                  onClick={applyCityFilter}
                >
                  Apply
                </Button>

                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="h-10 w-full min-w-[9.5rem] rounded-full border-border/65 bg-background/85 text-[10px] uppercase tracking-[0.14em] sm:w-[180px] sm:text-[11px]">
                    <SelectValue placeholder="Sort" />
                  </SelectTrigger>
                  <SelectContent align="end" className="rounded-2xl border-border/60">
                    <SelectItem value="newest">Newest First</SelectItem>
                    <SelectItem value="oldest">Oldest First</SelectItem>
                    <SelectItem value="price-low">Price: Low to High</SelectItem>
                    <SelectItem value="price-high">Price: High to Low</SelectItem>
                  </SelectContent>
                </Select>

                <div className="flex items-center rounded-full border border-border/65 bg-background/70 p-1">
                  <Button variant={viewMode === "grid" ? "secondary" : "ghost"} size="sm" onClick={() => setViewMode("grid")} className="h-8 rounded-full px-3">
                    <Grid3x3 className="h-4 w-4" />
                  </Button>
                  <Button variant={viewMode === "list" ? "secondary" : "ghost"} size="sm" onClick={() => setViewMode("list")} className="h-8 rounded-full px-3">
                    <List className="h-4 w-4" />
                  </Button>
                </div>

                <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
                  <Button
                    variant="outline"
                    className="h-10 rounded-full border-border/65 px-4 text-[10px] uppercase tracking-[0.14em] sm:hidden"
                    type="button"
                    onClick={() => setFilterSheetOpen(true)}
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                    More
                  </Button>
                  <SheetContent side="bottom" className="max-h-[86vh] rounded-t-[28px] border-border/65 bg-background/95 p-6">
                    <SheetHeader className="text-left">
                      <SheetTitle className="brand-serif text-2xl">All filters</SheetTitle>
                    </SheetHeader>
                    <ScrollArea className="mt-4 h-[min(68vh,520px)] pr-4">
                      <div className="flex flex-wrap gap-2 pb-4">{filtersMarkup}</div>
                    </ScrollArea>
                    <Button className="mt-2 h-11 w-full rounded-full" onClick={() => setFilterSheetOpen(false)}>
                      Done
                    </Button>
                  </SheetContent>
                </Sheet>
              </div>
            </div>

            <div className="relative -mx-1">
              <div className="pointer-events-none absolute left-0 top-0 z-10 h-full w-8 bg-gradient-to-r from-background/95 to-transparent" />
              <div className="pointer-events-none absolute right-0 top-0 z-10 h-full w-8 bg-gradient-to-l from-background/95 to-transparent" />
              <div className="flex gap-2 overflow-x-auto px-1 pb-1 scroll-smooth snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {filtersMarkup}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/40 pt-4">
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{filteredItems.length}</span> pieces
                {cityFilter ? (
                  <>
                    {" "}
                    in <span className="text-foreground">{cityFilter}</span>
                  </>
                ) : (
                  " · nationwide"
                )}
              </p>
              {hasActiveFilters ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 rounded-full text-[10px] uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground"
                  onClick={() => {
                    setSearchQuery("");
                    clearCityFilter();
                    clearSaleFilter();
                  }}
                >
                  Clear all filters
                </Button>
              ) : null}
            </div>
          </motion.div>

          {loading ? (
            <div
              className={cn(
                viewMode === "grid"
                  ? "grid grid-cols-2 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4"
                  : "flex flex-col gap-8",
              )}
            >
              {viewMode === "grid" ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <div key={`sk-${i}`} className="space-y-4">
                    <Skeleton className="aspect-[3/4] w-full rounded-2xl" />
                    <Skeleton className="h-5 w-[70%]" />
                    <Skeleton className="h-4 w-[40%]" />
                  </div>
                ))
              ) : (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={`lsk-${i}`} className="space-y-4 pb-8">
                    <Skeleton className="h-64 w-full rounded-2xl" />
                    <Skeleton className="h-10 w-[60%]" />
                  </div>
                ))
              )}
            </div>
          ) : filteredItems.length > 0 ? (
            <div
              className={cn(
                viewMode === "grid"
                  ? "grid grid-cols-2 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4"
                  : "flex flex-col gap-8",
              )}
            >
              {filteredItems.map((item, index) => (
                <ProductCard key={item.id} idx={index} view={viewMode} item={item} />
              ))}
            </div>
          ) : (
            <Card className="rounded-[2rem] border border-dashed border-border/70 bg-muted/35 p-12 text-center sm:p-16">
              <Package className="mx-auto mb-8 h-16 w-16 text-muted-foreground opacity-65" />
              <h3 className="brand-serif mb-4 text-3xl">Quiet rails for now</h3>
              <p className="mb-10 text-muted-foreground">
                {cityFilter
                  ? `No listings found in ${cityFilter}. Try another city or clear the city filter.`
                  : "Adjust filters — or steward the next drop by listing an heirloom piece."}
              </p>
              <Link href="/sell">
                <Button className="rounded-full px-14 text-[11px] uppercase tracking-[0.2em]">Submit a Listing</Button>
              </Link>
            </Card>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
