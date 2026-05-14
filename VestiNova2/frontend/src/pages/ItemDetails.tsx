import { useEffect, useState } from "react";
import { Link, useLocation, useRoute } from "wouter";
import {
  Heart,
  Share2,
  MapPin,
  Calendar,
  Shield,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Flag,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { conversationAPI, listingAPI, reportAPI, reviewAPI, savedItemAPI } from "@/lib/api";
import { addToCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";

type ReportReason = "fraud" | "counterfeit" | "abuse" | "spam" | "other";
type ReportTargetType = "listing" | "user";

export default function ItemDetail() {
  const [, navigate] = useLocation();
  const { isAuthenticated } = useAuth();
  const [match, params] = useRoute("/item/:id");
  const listingId = match ? params?.id : undefined;

  const [listing, setListing] = useState<any>(null);
  const [similarItems, setSimilarItems] = useState<any[]>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [liked, setLiked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [buying, setBuying] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [reportTargetType, setReportTargetType] = useState<ReportTargetType>("listing");
  const [reportTargetId, setReportTargetId] = useState("");
  const [reportReason, setReportReason] = useState<ReportReason>("other");
  const [reportDetails, setReportDetails] = useState("");
  const [sellerReviewSummary, setSellerReviewSummary] = useState<{ averageRating: number; totalReviews: number } | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!listingId) return;
      try {
        setLoading(true);
        setError("");

        const listingResponse = await listingAPI.getListingById(listingId);
        if (!listingResponse.success || !listingResponse.listing) {
          throw new Error(listingResponse.message || "Listing not found");
        }

        const current: any = listingResponse.listing;
        setListing(current);

        if (isAuthenticated) {
          try {
            const savedResponse = await savedItemAPI.getMySavedListings();
            if (savedResponse.success && Array.isArray(savedResponse.listings)) {
              setLiked(savedResponse.listings.some((item: any) => String(item.id) === String(current.id)));
            }
          } catch {
            setLiked(false);
          }
        } else {
          setLiked(false);
        }

        const sellerId = current?.sellerSnapshot?.id || current?.seller;
        if (sellerId) {
          try {
            const reviewsResponse = await reviewAPI.getUserReviews(String(sellerId), 5);
            if (reviewsResponse.success && reviewsResponse.summary) {
              setSellerReviewSummary(reviewsResponse.summary as { averageRating: number; totalReviews: number });
            }
          } catch {
            setSellerReviewSummary(null);
          }
        }

        const similarResponse = await listingAPI.getListings({
          category: current.category,
          limit: 8,
          sort: "newest",
        });

        if (similarResponse.success && Array.isArray(similarResponse.listings)) {
          setSimilarItems(
            similarResponse.listings
              .filter((item: any) => item.id !== current.id)
              .slice(0, 4)
          );
        }
      } catch (err: any) {
        setError(err.message || "Failed to load listing");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [listingId, isAuthenticated]);

  const images = (listing?.images || []).map((img: any) => `http://localhost:5000${img.url}`);

  const nextImage = () => {
    setCurrentImageIndex((prev) =>
      prev === images.length - 1 ? 0 : prev + 1
    );
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) =>
      prev === 0 ? images.length - 1 : prev - 1
    );
  };

  const handleShare = async () => {
    const shareData = {
      title: listing?.title || "Listing",
      text: `Check out this item on VestiNova`,
      url: window.location.href,
    };

    if (navigator.share) {
      await navigator.share(shareData);
      return;
    }

    await navigator.clipboard.writeText(window.location.href);
    alert("Link copied to clipboard");
  };

  const handleBuyNow = async () => {
    if (!listing?.id) return;

    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    try {
      setBuying(true);
      navigate(`/checkout?buyNow=${encodeURIComponent(String(listing.id))}`);
    } catch (err: any) {
      alert(err.message || "Failed to start checkout");
    } finally {
      setBuying(false);
    }
  };

  const handleAddToCart = async () => {
    if (!listing?.id) return;

    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    try {
      setAddingToCart(true);
      const added = addToCart({
        listingId: String(listing.id),
        title: listing.title,
        price: Number(listing.price || 0),
        originalPrice: listing.originalPrice,
        image: listing.images?.[0]?.url ? `http://localhost:5000${listing.images[0].url}` : "",
        category: listing.category,
        city: listing.city,
        sellerName: listing.sellerSnapshot?.name || "Seller",
        availableQuantity: Number(listing.availableQuantity || 0),
        quantity: 1,
      });

      if (!added) {
        alert("This item is already in your cart.");
        return;
      }

      alert("Added to cart.");
    } finally {
      setAddingToCart(false);
    }
  };

  const handleToggleSaved = async () => {
    if (!listing?.id) return;

    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    try {
      const response: any = await savedItemAPI.toggleSavedListing(String(listing.id));
      if (!response.success) {
        throw new Error(response.message || "Failed to update saved item");
      }

      setLiked(Boolean(response.isSaved));
      if (typeof response.favoritesCount === "number") {
        setListing((prev: any) => prev ? { ...prev, favoritesCount: response.favoritesCount } : prev);
      }
    } catch (err: any) {
      alert(err.message || "Failed to update saved item");
    }
  };

  const handleChatWithSeller = async () => {
    if (!listing?.id) return;

    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    try {
      const response = await conversationAPI.startConversation({ listingId: listing.id });
      if (!response.success) {
        throw new Error(response.message || "Failed to start conversation");
      }
      navigate("/dashboard?tab=messages");
    } catch (err: any) {
      alert(err.message || "Failed to start conversation");
    }
  };

  const openReportDialog = (targetType: ReportTargetType, targetId: string) => {
    if (!targetId) {
      alert("Unable to report this target right now.");
      return;
    }

    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    setReportTargetType(targetType);
    setReportTargetId(String(targetId));
    setReportReason("other");
    setReportDetails("");
    setReportDialogOpen(true);
  };

  const handleSubmitReport = async () => {
    if (!reportTargetId) {
      alert("Select a valid target to report.");
      return;
    }

    try {
      setReporting(true);
      const response = await reportAPI.createReport({
        targetType: reportTargetType,
        targetId: reportTargetId,
        reason: reportReason,
        details: reportDetails.trim(),
      });

      if (!response.success) {
        throw new Error(response.message || "Failed to submit report");
      }

      setReportDialogOpen(false);
      if (window.confirm("Report submitted. It is now visible to admins for moderation. View your report status in Dashboard?")) {
        navigate("/dashboard?tab=reports");
      }
    } catch (err: any) {
      alert(err.message || "Failed to submit report");
    } finally {
      setReporting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header isLoggedIn={isAuthenticated} />
        <div className="pt-24 flex items-center justify-center">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading listing...
          </div>
        </div>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="min-h-screen bg-background">
        <Header isLoggedIn={isAuthenticated} />
        <div className="pt-24 max-w-3xl mx-auto px-4 text-center">
          <h1 className="text-2xl font-bold mb-3">Listing not available</h1>
          <p className="text-muted-foreground mb-6">{error || "This listing was removed or is not approved yet."}</p>
          <Link href="/categories">
            <Button>Browse Listings</Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const discount = listing.originalPrice && listing.originalPrice > listing.price
    ? Math.round((1 - listing.price / listing.originalPrice) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-background">
      <Header isLoggedIn={isAuthenticated} />

      <div className="pt-20">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-8">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
            <button onClick={() => navigate("/")} className="hover:text-foreground">Home</button>
            <ChevronRight className="h-4 w-4" />
            <button onClick={() => navigate("/categories")} className="hover:text-foreground">{listing.category}</button>
            <ChevronRight className="h-4 w-4" />
            <span className="text-foreground line-clamp-1">{listing.title}</span>
          </div>

          <div className="grid lg:grid-cols-2 gap-8 mb-12">
            <div className="space-y-4">
              <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-muted">
                {images.length > 0 ? (
                  <img src={images[currentImageIndex]} alt={listing.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">No image</div>
                )}

                {images.length > 1 && (
                  <>
                    <button onClick={prevImage} className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 flex items-center justify-center">
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button onClick={nextImage} className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 flex items-center justify-center">
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}

                {discount > 0 && <Badge className="absolute top-4 left-4 z-20 rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-foreground shadow-lg border border-primary/30 whitespace-nowrap">{discount}% OFF</Badge>}
              </div>

              {images.length > 1 && (
                <div className="grid grid-cols-4 gap-3">
                  {images.map((img: string, index: number) => (
                    <button
                      key={img + index}
                      onClick={() => setCurrentImageIndex(index)}
                      className={`aspect-square rounded-lg overflow-hidden border-2 ${currentImageIndex === index ? "border-primary" : "border-transparent hover:border-border"}`}
                    >
                      <img src={img} alt={`thumbnail-${index + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-6">
              <div>
                <h1 className="text-3xl md:text-4xl font-bold mb-3">{listing.title}</h1>
                <div className="flex items-center gap-3 text-sm text-muted-foreground mb-4">
                  <div className="flex items-center gap-1"><Eye className="h-4 w-4" /><span>{listing.viewsCount || 0} views</span></div>
                  <span>•</span>
                  <div className="flex items-center gap-1"><Heart className="h-4 w-4" /><span>{listing.favoritesCount || 0} likes</span></div>
                  <span>•</span>
                  <div className="flex items-center gap-1"><Calendar className="h-4 w-4" /><span>Listed {new Date(listing.createdAt).toLocaleDateString()}</span></div>
                </div>

                <div className="flex items-baseline gap-3 mb-6">
                  <span className="text-4xl font-bold text-primary">Rs. {Number(listing.price).toLocaleString()}</span>
                  {listing.originalPrice ? (
                    <span className="text-xl text-muted-foreground line-through">Rs. {Number(listing.originalPrice).toLocaleString()}</span>
                  ) : null}
                </div>

                <div className="flex items-center gap-2 mb-6">
                  <Badge variant="secondary" className="text-sm px-3 py-1">{listing.category}</Badge>
                  <Badge variant="outline" className="text-sm px-3 py-1">{listing.condition}</Badge>
                  <Badge variant={Number(listing.availableQuantity || 0) > 0 ? "default" : "destructive"} className="text-sm px-3 py-1">
                    {Number(listing.availableQuantity || 0) > 0
                      ? `${Number(listing.availableQuantity)} in stock`
                      : "Out of stock"}
                  </Badge>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  size="lg"
                  className="flex-1 h-14 text-base gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
                  onClick={handleBuyNow}
                  disabled={buying || Number(listing.availableQuantity || 0) < 1}
                >
                  {buying ? <Loader2 className="h-5 w-5 animate-spin" /> : <MessageCircle className="h-5 w-5" />}
                  {buying ? "Placing Order..." : "Buy Now"}
                </Button>
                <Button size="lg" variant="outline" className="h-14 px-6" onClick={handleToggleSaved}>
                  <Heart className={`h-5 w-5 ${liked ? "fill-red-500 text-red-500" : ""}`} />
                </Button>
                <Button size="lg" variant="outline" className="h-14 px-6" onClick={handleShare}>
                  <Share2 className="h-5 w-5" />
                </Button>
              </div>

              <Button
                size="lg"
                variant="outline"
                className="w-full h-12"
                onClick={handleAddToCart}
                disabled={addingToCart || Number(listing.availableQuantity || 0) < 1}
              >
                {addingToCart ? "Adding..." : "Add to Cart"}
              </Button>

              <Button size="lg" variant="outline" className="w-full h-12 gap-2" onClick={handleChatWithSeller}>
                <MessageCircle className="h-5 w-5" />
                Chat with Seller
              </Button>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={listing.sellerSnapshot?.profilePhoto ? `http://localhost:5000${listing.sellerSnapshot.profilePhoto}` : ""} />
                        <AvatarFallback className="bg-primary text-white">
                          {(listing.sellerSnapshot?.name || "U").split(" ").map((n: string) => n[0]).join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold">{listing.sellerSnapshot?.name || "Seller"}</p>
                        <p className="text-sm text-muted-foreground">
                          {sellerReviewSummary && sellerReviewSummary.totalReviews > 0
                            ? `${sellerReviewSummary.averageRating}★ • ${sellerReviewSummary.totalReviews} review${sellerReviewSummary.totalReviews > 1 ? "s" : ""}`
                            : "Verified seller"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1 text-muted-foreground"
                        onClick={() => openReportDialog("user", String(listing.sellerSnapshot?.id || listing.seller || ""))}
                        disabled={reporting}
                      >
                        <Flag className="h-3.5 w-3.5" />
                        Report Seller
                      </Button>
                      <Button variant="outline" size="sm">Profile</Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground mb-1">Location</p>
                      <p className="font-medium">{listing.city || listing.sellerSnapshot?.location || "-"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground mb-1">Negotiable</p>
                      <p className="font-medium">{listing.negotiable ? "Yes" : "No"}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <h3 className="font-semibold text-lg mb-4">Item Details</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between py-2 border-b border-border"><span className="text-muted-foreground">Brand</span><span className="font-medium">{listing.brand || "-"}</span></div>
                    <div className="flex items-center justify-between py-2 border-b border-border"><span className="text-muted-foreground">Size</span><span className="font-medium">{listing.size || "-"}</span></div>
                    <div className="flex items-center justify-between py-2 border-b border-border"><span className="text-muted-foreground">Color</span><span className="font-medium">{listing.color || "-"}</span></div>
                    <div className="flex items-center justify-between py-2 border-b border-border"><span className="text-muted-foreground">Condition</span><span className="font-medium">{listing.condition}</span></div>
                    <div className="flex items-center justify-between py-2"><span className="text-muted-foreground">Location</span><div className="flex items-center gap-1 font-medium"><MapPin className="h-4 w-4" />{listing.city}</div></div>
                  </div>
                </CardContent>
              </Card>

              {listing.sellFaster?.enabled && (
                <Card className="border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/20">
                  <CardContent className="p-6">
                    <h3 className="font-semibold text-lg mb-4">Sell Faster Info</h3>
                    <div className="space-y-3 text-sm">
                      <div className="flex items-center justify-between py-2 border-b border-amber-200/60 dark:border-amber-900/50">
                        <span className="text-muted-foreground">Priority</span>
                        <Badge variant="outline" className="capitalize">{listing.sellFaster.priorityLabel || "standard"}</Badge>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-amber-200/60 dark:border-amber-900/50">
                        <span className="text-muted-foreground">Expected Sale Timeline</span>
                        <span className="font-medium">
                          {listing.sellFaster.expectedSaleDays ? `${listing.sellFaster.expectedSaleDays} day(s)` : "Not specified"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-amber-200/60 dark:border-amber-900/50">
                        <span className="text-muted-foreground">Best Contact Time</span>
                        <span className="font-medium capitalize">{listing.sellFaster.bestContactTime || "anytime"}</span>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="text-muted-foreground">Auto Price Drop</span>
                        <span className="font-medium">
                          {listing.sellFaster.allowAutoPriceDrop
                            ? `${listing.sellFaster.autoPriceDropPercent || "-"}% enabled`
                            : "Disabled"}
                        </span>
                      </div>
                      {listing.sellFaster.quickTips ? (
                        <div className="rounded-md border border-amber-200/60 dark:border-amber-900/50 bg-background/70 p-3 text-muted-foreground whitespace-pre-line">
                          {listing.sellFaster.quickTips}
                        </div>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              )}

              <Card className="border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/20">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Shield className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
                    <div className="text-sm">
                      <p className="font-medium text-blue-900 dark:text-blue-100 mb-1">Safety Tips</p>
                      <ul className="text-blue-700 dark:text-blue-300 space-y-1">
                        <li>• Meet in a public place for exchange</li>
                        <li>• Inspect item before payment</li>
                        <li>• Use secure payment methods</li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground gap-2"
                onClick={() => openReportDialog("listing", String(listing.id))}
                disabled={reporting}
              >
                <Flag className="h-4 w-4" />
                {reporting ? "Reporting..." : "Report this listing"}
              </Button>
            </div>
          </div>

          <Card className="mb-12">
            <CardContent className="p-6 md:p-8">
              <h2 className="text-2xl font-bold mb-4">Description</h2>
              <p className="text-muted-foreground leading-relaxed whitespace-pre-line">{listing.description}</p>
            </CardContent>
          </Card>

          {similarItems.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">Similar Items</h2>
                <Button variant="ghost" className="gap-2" onClick={() => navigate("/categories")}>View All <ChevronRight className="h-4 w-4" /></Button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {similarItems.map((item: any) => {
                  const cover = item.images?.[0]?.url ? `http://localhost:5000${item.images[0].url}` : "";
                  const off = item.originalPrice && item.originalPrice > item.price
                    ? Math.round((1 - item.price / item.originalPrice) * 100)
                    : 0;

                  return (
                    <Card key={item.id} className="group cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate(`/item/${item.id}`)}>
                      <CardContent className="p-0">
                        <div className="relative aspect-[3/4] overflow-hidden rounded-t-lg">
                          <img src={cover} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                          {off > 0 && <Badge className="absolute top-3 left-3 z-20 rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-foreground shadow-lg border border-primary/30 whitespace-nowrap">{off}% OFF</Badge>}
                        </div>
                        <div className="p-4">
                          <h3 className="font-semibold mb-2 line-clamp-1">{item.title}</h3>
                          <div className="flex items-baseline gap-2 mb-2">
                            <span className="text-lg font-bold text-primary">Rs. {Number(item.price).toLocaleString()}</span>
                            {item.originalPrice ? <span className="text-xs text-muted-foreground line-through">Rs. {Number(item.originalPrice).toLocaleString()}</span> : null}
                          </div>
                          <p className="text-sm text-muted-foreground">by {item.sellerSnapshot?.name || "Seller"}</p>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <Footer />

      <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Report</DialogTitle>
            <DialogDescription>
              Tell us what happened. Reports are sent directly to admin moderation.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Reporting</Label>
              <div className="rounded-md border bg-muted/30 px-3 py-2 text-sm">
                {reportTargetType === "listing" ? "Listing" : "Seller account"}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="report-reason">Reason</Label>
              <Select value={reportReason} onValueChange={(value) => setReportReason(value as ReportReason)}>
                <SelectTrigger id="report-reason">
                  <SelectValue placeholder="Select a reason" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fraud">Fraud</SelectItem>
                  <SelectItem value="counterfeit">Counterfeit item</SelectItem>
                  <SelectItem value="abuse">Abusive behavior</SelectItem>
                  <SelectItem value="spam">Spam</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="report-details">Details (optional)</Label>
              <Textarea
                id="report-details"
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Add details that help admins review this report"
                rows={4}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setReportDialogOpen(false)} disabled={reporting}>
              Cancel
            </Button>
            <Button onClick={handleSubmitReport} disabled={reporting} className="bg-primary text-primary-foreground">
              {reporting ? "Submitting..." : "Submit Report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
