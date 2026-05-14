import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import {
  Package,
  Upload,
  DollarSign,
  FileText,
  MapPin,
  CheckCircle2,
  ArrowLeft,
  X,
  Camera,
  Tag,
  Loader2,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { campaignAPI, listingAPI } from "@/lib/api";
import { LISTING_CATEGORIES } from "@/lib/listingCategories";

const conditions = [
  { value: "like-new", label: "Like New - Worn once or twice" },
  { value: "excellent", label: "Excellent - Minimal signs of wear" },
  { value: "good", label: "Good - Some signs of wear" },
  { value: "fair", label: "Fair - Noticeable wear but functional" },
];

const cities = [
  "Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad",
  "Multan", "Gujranwala", "Peshawar", "Quetta", "Sialkot"
];

export default function SellItem() {
  const [, navigate] = useLocation();
  const [submitted, setSubmitted] = useState(false);
  const [images, setImages] = useState<Array<{ file: File; preview: string }>>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [campaignsLoading, setCampaignsLoading] = useState(false);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    title: "",
    category: "",
    description: "",
    originalPrice: "",
    sellingPrice: "",
    quantity: "1",
    condition: "",
    size: "",
    brand: "",
    color: "",
    location: "",
    campaignId: "",
    sellFasterEnabled: false,
    sellFasterPriorityLabel: "standard",
    sellFasterExpectedSaleDays: "",
    sellFasterBestContactTime: "anytime",
    sellFasterAllowAutoPriceDrop: false,
    sellFasterAutoPriceDropPercent: "",
    sellFasterQuickTips: "",
  });

  useEffect(() => {
    const loadCampaigns = async () => {
      try {
        setCampaignsLoading(true);
        const response = await campaignAPI.getActiveCampaigns();
        const activeCampaigns = Array.isArray((response as any).campaigns) ? (response as any).campaigns : [];
        setCampaigns(activeCampaigns);
      } catch (error) {
        console.error("Failed to load campaigns", error);
        setCampaigns([]);
      } finally {
        setCampaignsLoading(false);
      }
    };

    loadCampaigns();
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    const remainingSlots = 5 - images.length;
    const filesToAdd = selectedFiles.slice(0, remainingSlots);
    const validFiles = filesToAdd.filter((file) => file.type.startsWith("image/"));

    if (validFiles.length !== filesToAdd.length) {
      alert("Only image files are allowed");
    }

    const mapped = validFiles.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));

    setImages((prev) => [...prev, ...mapped]);
    e.target.value = "";
  };

  const removeImage = (index: number) => {
    const image = images[index];
    if (image?.preview) URL.revokeObjectURL(image.preview);
    setImages(images.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    if (!formData.title || !formData.category || !formData.sellingPrice || !formData.location) {
      alert("Please fill in all required fields");
      return;
    }

    if (formData.sellFasterEnabled) {
      const expectedDays = Number(formData.sellFasterExpectedSaleDays);
      if (!Number.isInteger(expectedDays) || expectedDays < 1 || expectedDays > 60) {
        alert("For Sell Faster, expected sale days must be between 1 and 60");
        return;
      }

      if (formData.sellFasterAllowAutoPriceDrop) {
        const dropPercent = Number(formData.sellFasterAutoPriceDropPercent);
        if (!Number.isInteger(dropPercent) || dropPercent < 1 || dropPercent > 30) {
          alert("Auto price drop percent must be between 1 and 30");
          return;
        }
      }
    }

    if (images.length === 0) {
      alert("Please upload at least one image");
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = new FormData();
      payload.append("title", formData.title);
      payload.append("description", formData.description || "No description provided");
      payload.append("category", formData.category);
      payload.append("condition", formData.condition);
      payload.append("city", formData.location);
      payload.append("price", formData.sellingPrice);
      payload.append("quantity", formData.quantity || "1");
      if (formData.originalPrice) payload.append("originalPrice", formData.originalPrice);
      if (formData.brand) payload.append("brand", formData.brand);
      if (formData.size) payload.append("size", formData.size);
      if (formData.color) payload.append("color", formData.color);
      if (formData.campaignId) payload.append("campaignId", formData.campaignId);
      payload.append("negotiable", "true");
      payload.append("sellFasterEnabled", String(formData.sellFasterEnabled));
      payload.append("sellFasterPriorityLabel", formData.sellFasterPriorityLabel);
      payload.append("sellFasterExpectedSaleDays", formData.sellFasterExpectedSaleDays);
      payload.append("sellFasterBestContactTime", formData.sellFasterBestContactTime);
      payload.append("sellFasterAllowAutoPriceDrop", String(formData.sellFasterAllowAutoPriceDrop));
      payload.append("sellFasterAutoPriceDropPercent", formData.sellFasterAutoPriceDropPercent);
      payload.append("sellFasterQuickTips", formData.sellFasterQuickTips);

      images.forEach((img) => payload.append("images", img.file));

      const response = await listingAPI.createListing(payload);
      if (!response.success) {
        throw new Error(response.message || "Failed to create listing");
      }

      setSubmitted(true);
      setTimeout(() => {
        navigate("/dashboard");
      }, 1500);
    } catch (error: any) {
      alert(error.message || "Failed to create listing");
    } finally {
      setIsSubmitting(false);
    }
  };

  const calculateDiscount = () => {
    if (formData.originalPrice && formData.sellingPrice) {
      const original = parseFloat(formData.originalPrice);
      const selling = parseFloat(formData.sellingPrice);
      if (original > 0 && selling > 0) {
        return Math.round((1 - selling / original) * 100);
      }
    }
    return 0;
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-background">
        <Header isLoggedIn />
        <div className="flex items-center justify-center min-h-[80vh] px-4">
            <Card className="mx-auto max-w-lg w-full rounded-[2rem] border-border/55 bg-card/90 text-center shadow-[var(--shadow-md)] backdrop-blur-xl">
            <CardContent className="p-12">
              <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="h-8 w-8 text-white" />
              </div>
              <h2 className="text-2xl font-bold mb-4">Item Listed Successfully!</h2>
              <p className="text-muted-foreground mb-6">
                Your item has been submitted for admin review. It will be visible to buyers after approval.
              </p>
              <div className="space-y-3">
                <Button 
                  className="w-full bg-primary text-primary-foreground"
                  onClick={() => navigate("/dashboard")}
                >
                  View My Listings
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => {
                    setSubmitted(false);
                    setFormData({
                      title: "", category: "", description: "", originalPrice: "",
                      sellingPrice: "", quantity: "1", condition: "", size: "", brand: "", color: "", location: "", campaignId: "",
                      sellFasterEnabled: false, sellFasterPriorityLabel: "standard", sellFasterExpectedSaleDays: "",
                      sellFasterBestContactTime: "anytime", sellFasterAllowAutoPriceDrop: false, sellFasterAutoPriceDropPercent: "", sellFasterQuickTips: ""
                    });
                    images.forEach((img) => URL.revokeObjectURL(img.preview));
                    setImages([]);
                  }}
                >
                  List Another Item
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header isLoggedIn />
      
      {/* Hero Section */}
      <section className="page-with-navbar border-b border-border/35 bg-gradient-to-br from-secondary/25 via-background to-transparent pb-12">
        <div className="luxury-container pt-10 md:pt-12">
          <Button variant="ghost" className="group mb-10 gap-2 rounded-full px-5 text-[11px] uppercase tracking-[0.22em] text-muted-foreground hover:text-foreground" onClick={() => navigate("/dashboard")}>
            <ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-1" />
            Back to dashboard
          </Button>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }} className="max-w-4xl">
            <Badge variant="secondary" className="rounded-full border border-border/50 px-4 py-1 text-[10px] uppercase tracking-[0.32em] backdrop-blur-sm">
              Concierge listing desk
            </Badge>
            <h1 className="section-title mt-6 text-[2.65rem] md:text-5xl">
              Release a piece <span className="text-muted-foreground">into the archive.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
              Provide honest detail, imagery, and polish so moderators can usher your listing faster.
            </p>

            <motion.ol className="mt-12 grid gap-3 md:grid-cols-3" initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}>
              {[
                { label: "Imagery", descriptor: "Five angles" },
                { label: "Essentials", descriptor: "Specs & story" },
                { label: "Visibility", descriptor: "Pricing & city" },
              ].map((step, i) => (
                <motion.li
                  key={step.label}
                  variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}
                  className="rounded-2xl border border-border/50 bg-background/70 p-4 backdrop-blur"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-muted-foreground">{`0${i + 1}`}</p>
                  <p className="brand-serif mt-2 text-xl">{step.label}</p>
                  <p className="text-xs text-muted-foreground">{step.descriptor}</p>
                </motion.li>
              ))}
            </motion.ol>
          </motion.div>
        </div>
      </section>

      {/* Form Section */}
      <section className="pb-24 pt-8">
        <div className="max-w-4xl mx-auto px-4 md:px-6">
          <div className="space-y-6">
            {/* Images Upload */}
            <Card className="rounded-[2rem] border-border/55 bg-card/85 shadow-[var(--shadow-sm)] backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Camera className="h-5 w-5 text-primary" />
                  Product Images
                </CardTitle>
                <CardDescription>
                  Add up to 5 high-quality photos of your item (Required)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  {images.map((img, index) => (
                    <div key={index} className="relative aspect-square rounded-lg overflow-hidden border-2 border-border">
                      <img src={img.preview} alt={`Upload ${index + 1}`} className="w-full h-full object-cover" />
                      <button
                        onClick={() => removeImage(index)}
                        className="absolute top-2 right-2 w-6 h-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {images.length < 5 && (
                    <label className="aspect-square rounded-lg border-2 border-dashed border-border hover:border-primary transition-colors flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-primary cursor-pointer">
                      <Upload className="h-6 w-6" />
                      <span className="text-xs">Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={handleImageUpload}
                      />
                    </label>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-3">
                  * First image will be the cover photo. JPG, PNG or WEBP. Max 5MB each.
                </p>
              </CardContent>
            </Card>

            {/* Basic Information */}
            <Card className="rounded-[2rem] border-border/55 bg-card/85 shadow-[var(--shadow-sm)] backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  Basic Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Item Title *</Label>
                  <Input
                    id="title"
                    placeholder="e.g., Red Bridal Lehenga - Designer Wear"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="category">Category *</Label>
                    <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                      <SelectTrigger id="category">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {LISTING_CATEGORIES.map((cat) => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="condition">Condition *</Label>
                    <Select value={formData.condition} onValueChange={(v) => setFormData({ ...formData, condition: v })}>
                      <SelectTrigger id="condition">
                        <SelectValue placeholder="Select condition" />
                      </SelectTrigger>
                      <SelectContent>
                        {conditions.map((cond) => (
                          <SelectItem key={cond.value} value={cond.value}>{cond.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="quantity">Available Quantity *</Label>
                    <Input
                      id="quantity"
                      type="number"
                      min={1}
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe your item, its features, and why you're selling it..."
                    className="min-h-[120px]"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="brand">Brand</Label>
                    <Input
                      id="brand"
                      placeholder="e.g., Maria.B"
                      value={formData.brand}
                      onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="size">Size</Label>
                    <Input
                      id="size"
                      placeholder="e.g., Medium, 38"
                      value={formData.size}
                      onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="color">Color</Label>
                    <Input
                      id="color"
                      placeholder="e.g., Red, Blue"
                      value={formData.color}
                      onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Pricing */}
            <Card className="rounded-[2rem] border-border/55 bg-card/85 shadow-[var(--shadow-sm)] backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-primary" />
                  Pricing
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="originalPrice">Original Price (PKR)</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-3 text-muted-foreground">Rs.</span>
                      <Input
                        id="originalPrice"
                        type="number"
                        placeholder="50000"
                        className="pl-12"
                        value={formData.originalPrice}
                        onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="sellingPrice">Your Selling Price (PKR) *</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-3 text-muted-foreground">Rs.</span>
                      <Input
                        id="sellingPrice"
                        type="number"
                        placeholder="25000"
                        className="pl-12"
                        value={formData.sellingPrice}
                        onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {calculateDiscount() > 0 && (
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-green-50 dark:bg-green-950/20">
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                    <p className="text-sm font-medium text-green-600">
                      Great! You're offering {calculateDiscount()}% discount
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Campaign Selection */}
            <Card className="rounded-[2rem] border-border/55 bg-card/85 shadow-[var(--shadow-sm)] backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Tag className="h-5 w-5 text-primary" />
                  Campaign (Optional)
                </CardTitle>
                <CardDescription>
                  Post this item directly into an active campaign so buyers discover it faster.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {campaignsLoading ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading active campaigns...
                  </div>
                ) : (
                  <>
                    <Select value={formData.campaignId || "none"} onValueChange={(v) => setFormData({ ...formData, campaignId: v === "none" ? "" : v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select campaign" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No campaign</SelectItem>
                        {campaigns.map((campaign: any) => (
                          <SelectItem key={campaign.id || campaign._id} value={String(campaign.id || campaign._id)}>
                            {campaign.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {formData.campaignId && (() => {
                      const selectedCampaign = campaigns.find((campaign: any) => String(campaign.id || campaign._id) === String(formData.campaignId));
                      if (!selectedCampaign) return null;

                      return (
                        <div className="rounded-lg border bg-muted/20 p-3 text-sm">
                          <p className="font-medium mb-1">{selectedCampaign.title}</p>
                          <p className="text-muted-foreground mb-2">{selectedCampaign.subtitle}</p>
                          <div className="flex flex-wrap gap-2 text-xs">
                            <Badge variant="outline">Min discount: {selectedCampaign.minDiscount || 0}%</Badge>
                            <Badge variant="outline">
                              Categories: {Array.isArray(selectedCampaign.categoryFilters) && selectedCampaign.categoryFilters.length > 0
                                ? selectedCampaign.categoryFilters.join(", ")
                                : "All"}
                            </Badge>
                          </div>
                        </div>
                      );
                    })()}
                  </>
                )}
              </CardContent>
            </Card>

            {/* Sell Faster */}
            <Card className="rounded-[2rem] border-border/55 bg-card/85 shadow-[var(--shadow-sm)] backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-primary" />
                  Sell Faster (Optional)
                </CardTitle>
                <CardDescription>
                  Add extra selling preferences to make your listing more conversion-focused like professional marketplaces.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="font-medium">Enable Sell Faster</p>
                    <p className="text-xs text-muted-foreground">Tell buyers your urgency and preferred deal conditions.</p>
                  </div>
                  <Switch
                    checked={formData.sellFasterEnabled}
                    onCheckedChange={(checked) =>
                      setFormData({
                        ...formData,
                        sellFasterEnabled: checked,
                        sellFasterAllowAutoPriceDrop: checked ? formData.sellFasterAllowAutoPriceDrop : false,
                      })
                    }
                  />
                </div>

                {formData.sellFasterEnabled && (
                  <>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="sellFasterPriorityLabel">Priority Level</Label>
                        <Select
                          value={formData.sellFasterPriorityLabel}
                          onValueChange={(v) => setFormData({ ...formData, sellFasterPriorityLabel: v })}
                        >
                          <SelectTrigger id="sellFasterPriorityLabel">
                            <SelectValue placeholder="Select priority" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="standard">Standard</SelectItem>
                            <SelectItem value="featured">Featured</SelectItem>
                            <SelectItem value="urgent">Urgent Sale</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="sellFasterExpectedSaleDays">Expected Sale Timeline (Days)</Label>
                        <Input
                          id="sellFasterExpectedSaleDays"
                          type="number"
                          min={1}
                          max={60}
                          placeholder="e.g., 7"
                          value={formData.sellFasterExpectedSaleDays}
                          onChange={(e) => setFormData({ ...formData, sellFasterExpectedSaleDays: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="sellFasterBestContactTime">Best Contact Time</Label>
                      <Select
                        value={formData.sellFasterBestContactTime}
                        onValueChange={(v) => setFormData({ ...formData, sellFasterBestContactTime: v })}
                      >
                        <SelectTrigger id="sellFasterBestContactTime">
                          <SelectValue placeholder="Select contact time" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="anytime">Anytime</SelectItem>
                          <SelectItem value="morning">Morning</SelectItem>
                          <SelectItem value="afternoon">Afternoon</SelectItem>
                          <SelectItem value="evening">Evening</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-3 rounded-lg border p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Allow Auto Price Drop</p>
                          <p className="text-xs text-muted-foreground">Enable automatic price drop if item is unsold.</p>
                        </div>
                        <Switch
                          checked={formData.sellFasterAllowAutoPriceDrop}
                          onCheckedChange={(checked) =>
                            setFormData({
                              ...formData,
                              sellFasterAllowAutoPriceDrop: checked,
                              sellFasterAutoPriceDropPercent: checked ? formData.sellFasterAutoPriceDropPercent : "",
                            })
                          }
                        />
                      </div>

                      {formData.sellFasterAllowAutoPriceDrop && (
                        <div className="space-y-2">
                          <Label htmlFor="sellFasterAutoPriceDropPercent">Auto Price Drop (%)</Label>
                          <Input
                            id="sellFasterAutoPriceDropPercent"
                            type="number"
                            min={1}
                            max={30}
                            placeholder="e.g., 10"
                            value={formData.sellFasterAutoPriceDropPercent}
                            onChange={(e) => setFormData({ ...formData, sellFasterAutoPriceDropPercent: e.target.value })}
                          />
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="sellFasterQuickTips">Quick Seller Note</Label>
                      <Textarea
                        id="sellFasterQuickTips"
                        placeholder="e.g., Can dispatch same day, serious buyers only, price slightly negotiable"
                        className="min-h-[90px]"
                        maxLength={280}
                        value={formData.sellFasterQuickTips}
                        onChange={(e) => setFormData({ ...formData, sellFasterQuickTips: e.target.value })}
                      />
                      <p className="text-xs text-muted-foreground text-right">
                        {formData.sellFasterQuickTips.length}/280
                      </p>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Location */}
            <Card className="rounded-[2rem] border-border/55 bg-card/85 shadow-[var(--shadow-sm)] backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-primary" />
                  Location
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label htmlFor="location">City *</Label>
                  <Select value={formData.location} onValueChange={(v) => setFormData({ ...formData, location: v })}>
                    <SelectTrigger id="location">
                      <SelectValue placeholder="Select your city" />
                    </SelectTrigger>
                    <SelectContent>
                      {cities.map((city) => (
                        <SelectItem key={city} value={city}>{city}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Submit Buttons */}
            <div className="flex gap-4">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => navigate("/dashboard")}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="flex-1 gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <Package className="h-4 w-4" />
                {isSubmitting ? "Listing..." : "List Item"}
              </Button>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}