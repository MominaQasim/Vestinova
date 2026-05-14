import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import {
  Heart,
  Search,
  SlidersHorizontal,
  Grid3x3,
  List,
  Package,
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

const formatCondition = (raw?: string) => {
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

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: Math.min(idx * 0.04, 0.32), ease: [0.33, 1, 0.68, 1] }}
      className={cn(isList ? "pb-8" : "break-inside-avoid pb-6")}
    >
      <Card
        className={cn(
          "group relative cursor-pointer overflow-hidden rounded-2xl border border-border/45 bg-card/80 shadow-[var(--shadow-2xs)] transition-[transform,box-shadow,border-color] duration-500 hover:-translate-y-1.5 hover:border-[hsl(43_59%_63%/0.22)] hover:shadow-[0_28px_64px_-32px_hsl(0_0%_0%/0.38),0_0_0_1px_hsl(43_59%_63%/0.1)]",
          isList && "sm:flex sm:items-stretch",
        )}
        onClick={() => navigate(`/item/${item.id}`)}
      >
        <div className={cn("relative overflow-hidden bg-muted", isList && "w-full shrink-0 sm:w-72")}>
          <div className={cn(!isList ? "aspect-[3/4]" : "", "relative h-full")}>
            <img src={item.image} alt={item.title} className={cn(isList ? "h-64 w-full sm:h-[300px]" : "h-full w-full", "object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.05]")} />
          </div>
          {discount > 0 && (
            <Badge className="absolute left-3 top-3 z-20 whitespace-nowrap rounded-full border border-white/30 bg-black/50 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white shadow-lg backdrop-blur-md">
              {discount}% Off
            </Badge>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setLiked(!liked);
            }}
            type="button"
            className="absolute bottom-3 right-3 flex h-10 w-10 translate-y-1 items-center justify-center rounded-full border border-background/65 bg-background/75 text-foreground opacity-0 backdrop-blur-md transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100 dark:border-secondary/65"
          >
            <Heart className={cn("h-4 w-4", liked && "fill-brand-rose text-brand-rose")} />
          </button>
        </div>

        <CardContent className={cn("flex flex-1 flex-col justify-between gap-4 p-5 md:p-6", isList && "sm:justify-center py-10")}>
          <div>
            {item.brand ? (
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-brand-gold">{item.brand}</p>
            ) : null}
            <h4 className="brand-serif line-clamp-2 text-lg leading-snug md:text-xl">{item.title}</h4>
            {item.condition ? (
              <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">{formatCondition(item.condition)}</p>
            ) : null}
            <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-lg font-medium tracking-[0.04em] md:text-xl">Rs. {Number(item.price).toLocaleString()}</span>
              {item.originalPrice ? (
                <span className="text-sm text-muted-foreground line-through">Rs. {Number(item.originalPrice).toLocaleString()}</span>
              ) : null}
            </div>
          </div>
          <div className="flex items-end justify-between gap-4 border-t border-border/55 pt-4 text-sm">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium uppercase tracking-[0.1em] text-foreground">{item.sellerName}</p>
              <p className="truncate text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{item.city}</p>
            </div>
            {item.category ? (
              <Badge variant="outline" className="shrink-0 rounded-full border-border/55 bg-background/60 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                {item.category}
              </Badge>
            ) : (
              <span className="shrink-0 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
                VestiNova
              </span>
            )}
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

    if (categoryFromQuery) {
      setSelectedCategory(categoryFromQuery);
    }

    if (saleFromQuery) {
      setSelectedSale(saleFromQuery);
    } else {
      setSelectedSale("all");
    }
  }, [location]);

  useEffect(() => {
    const loadListings = async () => {
      try {
        setLoading(true);
        const [listingsResponse, campaignsResponse] = await Promise.all([
          listingAPI.getListings({ limit: 100, sort: "newest" }),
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
  }, []);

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
      "rounded-full px-5 text-[11px] font-semibold uppercase tracking-[0.15em] shrink-0 whitespace-nowrap justify-start lg:justify-start transition-colors duration-300",
      active
        ? "!bg-gradient-to-br !from-[#E4C88A] !via-[#D6B36A] !to-[#A67C52] !text-[#0D0D0F] !border-[hsl(43_59%_63%/0.45)] shadow-[0_12px_40px_-14px_hsla(43,59%,45%,0.35)] hover:!brightness-105 dark:!shadow-[0_14px_44px_-16px_hsla(43,59%,40%,0.45)]"
        : "border-border/60 bg-background/55 text-muted-foreground hover:border-[hsl(43_59%_63%/0.28)] hover:bg-background/80 hover:text-foreground backdrop-blur-md",
    );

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
                  : "Second-hand runway, bridals, tailoring, sneakers, handbags — thoughtfully moderated for trust."}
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
        <div className="luxury-container flex flex-col gap-12 lg:flex-row lg:gap-14">
          <aside className="hidden w-[17.75rem] shrink-0 lg:block">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.33, 1, 0.68, 1] }}
              className="glass-card sticky top-[7.8rem] max-h-[calc(100vh-8rem)] space-y-4 rounded-[2rem] border border-border/50 p-7 shadow-[var(--shadow-md)] dark:border-white/[0.08]"
            >
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-muted-foreground">Refine roster</p>
                <p className="brand-serif mt-2 text-xl">Stories & aisles</p>
              </div>
              <ScrollArea className="max-h-[calc(100vh-12rem)] pr-4">
                <div className="flex flex-col gap-3">{filtersMarkup}</div>
              </ScrollArea>
            </motion.div>
          </aside>

          <div className="min-w-0 flex-1 space-y-8">
            <div className="flex gap-3 overflow-x-auto pb-3 lg:hidden snap-x snap-mandatory">{filtersMarkup}</div>

            <div className="flex flex-wrap items-start justify-between gap-6 rounded-[1.8rem] border border-border/55 bg-muted/35 p-6 backdrop-blur">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-muted-foreground">Inventory signal</p>
                <p className="brand-serif mt-3 text-[1.95rem] leading-tight">
                  Showing <span className="text-muted-foreground">{filteredItems.length}</span> heirloom-ready pieces
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
                  <Button
                    variant="outline"
                    className="lg:hidden rounded-xl border-border/65 bg-background/85 px-4 text-[11px] uppercase tracking-[0.16em]"
                    type="button"
                    onClick={() => setFilterSheetOpen(true)}
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                    Filters
                  </Button>
                  <SheetContent side="bottom" className="max-h-[86vh] rounded-t-[28px] border-border/65 bg-background/95 p-6">
                    <SheetHeader className="text-left">
                      <SheetTitle className="brand-serif text-2xl">Refine marketplace</SheetTitle>
                    </SheetHeader>
                    <ScrollArea className="mt-4 h-[min(68vh,520px)] pr-5">
                      <div className="flex flex-col gap-3 pb-4">{filtersMarkup}</div>
                    </ScrollArea>
                    <Button className="mt-2 h-11 w-full rounded-full text-[11px] uppercase tracking-[0.2em]" onClick={() => setFilterSheetOpen(false)}>
                      Apply & close
                    </Button>
                  </SheetContent>
                </Sheet>

                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="h-11 w-[200px] rounded-full border-border/65 bg-background/85 backdrop-blur text-[11px] uppercase tracking-[0.16em]">
                    <SelectValue placeholder="Sort" />
                  </SelectTrigger>
                  <SelectContent align="end" className="rounded-2xl border-border/60">
                    <SelectItem value="newest">Newest First</SelectItem>
                    <SelectItem value="oldest">Oldest First</SelectItem>
                    <SelectItem value="price-low">Price: Low → High</SelectItem>
                    <SelectItem value="price-high">Price: High → Low</SelectItem>
                  </SelectContent>
                </Select>

                <div className="flex items-center rounded-full border border-border/65 bg-background/70 p-1 shadow-inner backdrop-blur">
                  <Button variant={viewMode === "grid" ? "secondary" : "ghost"} size="sm" onClick={() => setViewMode("grid")} className="rounded-full px-4">
                    <Grid3x3 className="h-4 w-4" />
                  </Button>
                  <Button variant={viewMode === "list" ? "secondary" : "ghost"} size="sm" onClick={() => setViewMode("list")} className="rounded-full px-4">
                    <List className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {loading ? (
              <div className={`${viewMode === "grid" ? "columns-1 gap-x-10 sm:columns-2 xl:columns-3" : ""}`}>
                {viewMode === "grid" ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <div key={`sk-${i}`} className="mb-12 break-inside-avoid">
                      <Skeleton className="aspect-[3/4] w-full" />
                      <Skeleton className="mt-6 h-6 w-[70%]" />
                      <Skeleton className="mt-3 h-5 w-[40%]" />
                    </div>
                  ))
                ) : (
                  Array.from({ length: 4 }).map((_, i) => (
                    <div key={`lsk-${i}`} className="space-y-4 pb-12">
                      <Skeleton className="h-64 w-full" />
                      <Skeleton className="h-10 w-[60%]" />
                    </div>
                  ))
                )}
              </div>
            ) : filteredItems.length > 0 ? (
              <div
                className={cn(viewMode === "grid" ? "columns-1 gap-x-10 sm:columns-2 xl:columns-3 [&>*]:break-inside-avoid" : "flex flex-col gap-12")}
              >
                {filteredItems.map((item, index) =>
                  viewMode === "grid" ? (
                    <div key={item.id} className="mb-12">
                      <ProductCard idx={index} view="grid" item={item} />
                    </div>
                  ) : (
                    <ProductCard key={item.id} idx={index} view="list" item={item} />
                  ),
                )}
              </div>
            ) : (
              <Card className="rounded-[2rem] border border-dashed border-border/70 bg-muted/35 p-16 text-center">
                <Package className="mx-auto mb-8 h-16 w-16 text-muted-foreground opacity-65" />
                <h3 className="brand-serif text-3xl mb-4">Quiet rails for now</h3>
                <p className="mb-10 text-muted-foreground">Adjust filters — or steward the next drop by listing an heirloom piece.</p>
                <Link href="/sell">
                  <Button className="rounded-full px-14 text-[11px] uppercase tracking-[0.2em]">Submit a Listing</Button>
                </Link>
              </Card>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
