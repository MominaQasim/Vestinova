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
  Sparkles,
  Shield,
  ImagePlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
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
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { campaignAPI, listingAPI, promotionAPI } from "@/lib/api";
import { LISTING_CATEGORIES } from "@/lib/listingCategories";

const conditions = [
  { value: "like-new", label: "Like New - Worn once or twice" },
  { value: "excellent", label: "Excellent - Minimal signs of wear" },
  { value: "good", label: "Good - Some signs of wear" },
  { value: "fair", label: "Fair - Noticeable wear but functional" },
];

const cities = [
  "Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad",
  "Multan", "Gujranwala", "Peshawar", "Quetta", "Sialkot", "Gujrat", "Jehlum", "Kharian", "LalaMusa", "Wazirabad", "Sargodah",
];

const STEPS = [
  { id: "01", label: "Imagery", hint: "Up to 5 editorial shots" },
  { id: "02", label: "Story", hint: "Title, aisle & condition" },
  { id: "03", label: "Value", hint: "Pricing & visibility" },
];

function FormSection({
  step,
  icon: Icon,
  title,
  subtitle,
  children,
  className,
}: {
  step: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-8%" }}
      transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 1] }}
      className={cn(
        "glass-card overflow-hidden rounded-[1.75rem] border border-border/50 shadow-[var(--shadow-sm)]",
        className,
      )}
    >
      <div className="flex items-start gap-4 border-b border-border/40 bg-gradient-to-r from-[hsl(43_59%_63%/0.08)] via-transparent to-transparent px-5 py-5 sm:px-7">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[hsl(43_59%_63%/0.35)] bg-gradient-to-br from-[#E4C88A]/25 via-background to-muted/30 shadow-inner">
          <Icon className="h-5 w-5 text-[hsl(43_59%_48%)] dark:text-[hsl(43_59%_68%)]" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-muted-foreground">Step {step}</p>
          <h2 className="brand-serif mt-1 text-xl leading-tight sm:text-2xl">{title}</h2>
          {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
        </div>
      </div>
      <div className="space-y-5 p-5 sm:p-7">{children}</div>
    </motion.section>
  );
}

function FieldLabel({ htmlFor, children, required }: { htmlFor?: string; children: React.ReactNode; required?: boolean }) {
  return (
    <Label htmlFor={htmlFor} className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
      {children}
      {required ? <span className="ml-1 text-[hsl(43_59%_55%)]">*</span> : null}
    </Label>
  );
}

export default function SellItem() {
  const [, navigate] = useLocation();
  const [submitted, setSubmitted] = useState(false);
  const [images, setImages] = useState<Array<{ file: File; preview: string }>>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [campaignsLoading, setCampaignsLoading] = useState(false);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [selectedPromotionTier, setSelectedPromotionTier] = useState<string | null>(null);
  const [promotionReceiptFile, setPromotionReceiptFile] = useState<File | null>(null);
  const [promotionReceiptPreview, setPromotionReceiptPreview] = useState<string | null>(null);
  const [promotionTiers, setPromotionTiers] = useState<any[]>([]);
  const [showReceiptUpload, setShowReceiptUpload] = useState(false);
  const [pendingTierSelection, setPendingTierSelection] = useState<string | null>(null);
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

  useEffect(() => {
    const loadPromotionTiers = async () => {
      try {
        const response = await promotionAPI.getTiers();
        setPromotionTiers((response as any).tiers || []);
      } catch (error) {
        console.error("Failed to load promotion tiers", error);
        setPromotionTiers([]);
      }
    };

    loadPromotionTiers();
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

      images.forEach((img) => payload.append("images", img.file));

      // Create listing
      const response = await listingAPI.createListing(payload);
      if (!response.success) {
        throw new Error(response.message || "Failed to create listing");
      }

      const listingId = (response as any).listing?._id;

      // If a promotion tier was selected with receipt, apply it to the listing
      if (selectedPromotionTier && promotionReceiptFile && listingId) {
        try {
          const receiptPayload = new FormData();
          receiptPayload.append("listingId", listingId);
          receiptPayload.append("tier", selectedPromotionTier);
          receiptPayload.append("receipt", promotionReceiptFile);
          
          // Submit promotion with receipt
          const promoResponse = await promotionAPI.createPromotionWithReceipt(receiptPayload);
          if (!promoResponse.success) {
            console.error("Promotion creation warning:", promoResponse.message);
          }
        } catch (promoError: any) {
          console.error("Promotion application warning:", promoError.message);
          // Continue anyway - listing was created successfully
        }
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

  const handleTierSelection = (tier: string) => {
    // If already selecting this tier, deselect it
    if (selectedPromotionTier === tier) {
      setSelectedPromotionTier(null);
      setPromotionReceiptFile(null);
      setPromotionReceiptPreview(null);
      return;
    }

    // Show receipt upload dialog
    setPendingTierSelection(tier);
    setShowReceiptUpload(true);
  };

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file");
      return;
    }

    const preview = URL.createObjectURL(file);
    setPromotionReceiptFile(file);
    setPromotionReceiptPreview(preview);
  };

  const confirmReceiptAndTier = () => {
    if (!promotionReceiptFile) {
      alert("Please upload a receipt image");
      return;
    }

    if (!pendingTierSelection) {
      alert("Tier not selected");
      return;
    }

    // Confirm selection
    setSelectedPromotionTier(pendingTierSelection);
    setShowReceiptUpload(false);
    setPendingTierSelection(null);
    alert("✓ Receipt uploaded! Your listing will be promoted with the " + pendingTierSelection.toUpperCase() + " tier.");
  };

  const cancelReceiptUpload = () => {
    setShowReceiptUpload(false);
    setPendingTierSelection(null);
    if (promotionReceiptPreview) {
      URL.revokeObjectURL(promotionReceiptPreview);
    }
    setPromotionReceiptFile(null);
    setPromotionReceiptPreview(null);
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

  const discountPct = calculateDiscount();
  const coverPreview = images[0]?.preview;
  const selectedCampaign = campaigns.find(
    (c: any) => String(c.id || c._id) === String(formData.campaignId),
  );

  if (submitted) {
    return (
      <div className="relative min-h-screen overflow-hidden bg-background">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,hsl(43_59%_63%/0.18),transparent_55%)]" />
        <Header isLoggedIn />
        <div className="luxury-container flex min-h-[80vh] items-center justify-center px-4 py-16">
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 1] }}
            className="glass-card w-full max-w-lg rounded-[2rem] border border-border/50 p-10 text-center shadow-[var(--shadow-md)] sm:p-12"
          >
            <div className="relative mx-auto mb-8 flex h-20 w-20 items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-gradient-to-br from-[#E4C88A] via-[#D6B36A] to-[#A67C52] opacity-30 blur-xl" />
              <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-[hsl(43_59%_63%/0.45)] bg-gradient-to-br from-[#E4C88A] to-[#A67C52] text-[#0D0D0F]">
                <CheckCircle2 className="h-8 w-8" />
              </div>
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-muted-foreground">Submission received</p>
            <h2 className="brand-serif mt-3 text-3xl">Your piece enters the archive</h2>
            <p className="mt-4 text-muted-foreground leading-relaxed">
              Moderators are reviewing your listing. Once approved, it goes live for buyers across Pakistan.
            </p>
            <div className="mt-8 flex flex-col gap-3">
              <Button
                className="btn-shimmer-hover h-12 w-full overflow-hidden rounded-full text-[11px] uppercase tracking-[0.18em]"
                onClick={() => navigate("/dashboard")}
              >
                View my listings
              </Button>
              <Button
                variant="outline"
                className="h-11 w-full rounded-full text-[11px] uppercase tracking-[0.16em]"
                onClick={() => {
                  setSubmitted(false);
                  setFormData({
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
                  });
                  images.forEach((img) => URL.revokeObjectURL(img.preview));
                  setImages([]);
                  setSelectedPromotionTier(null);
                  setPromotionReceiptFile(null);
                  setPromotionReceiptPreview(null);
                }}
              >
                List another piece
              </Button>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-background">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_45%_at_80%_0%,hsl(43_59%_63%/0.12),transparent_50%)]" />
      <div className="luxury-grain pointer-events-none fixed inset-0 z-0" />
      <Header isLoggedIn />

      <section className="page-with-navbar relative border-b border-border/35 pb-10">
        <div className="luxury-container pt-8 md:pt-10">
          <Button
            variant="ghost"
            className="group mb-8 gap-2 rounded-full px-4 text-[10px] uppercase tracking-[0.22em] text-muted-foreground hover:text-foreground"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-1" />
            Back to dashboard
          </Button>

          <div className="grid gap-10 lg:grid-cols-[1.15fr_minmax(0,0.85fr)] lg:items-end">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }}>
              <Badge className="rounded-full border border-[hsl(43_59%_63%/0.35)] bg-[hsl(43_59%_63%/0.1)] px-4 py-1 text-[10px] font-semibold uppercase tracking-[0.32em] text-[hsl(43_59%_48%)]">
                <Sparkles className="mr-1.5 inline h-3 w-3" />
                Concierge listing studio
              </Badge>
              <h1 className="section-title mt-5 text-[2.4rem] leading-[1.05] md:text-[3.25rem]">
                Curate your <span className="text-muted-foreground">next listing</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
                A editorial-first flow — imagery, story, and value — crafted for faster moderation and stronger buyer trust.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="grid grid-cols-3 gap-2 sm:gap-3"
            >
              {STEPS.map((step) => (
                <div
                  key={step.id}
                  className="rounded-2xl border border-border/50 bg-background/60 px-3 py-3 backdrop-blur-md sm:px-4 sm:py-4"
                >
                  <p className="text-[9px] font-semibold uppercase tracking-[0.28em] text-[hsl(43_59%_55%)]">{step.id}</p>
                  <p className="brand-serif mt-1 text-base sm:text-lg">{step.label}</p>
                  <p className="mt-0.5 hidden text-[10px] text-muted-foreground sm:block">{step.hint}</p>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      <section className="relative pb-28 pt-6">
        <div className="luxury-container">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-12">
            <div className="min-w-0 space-y-7">
              <FormSection step="01" icon={Camera} title="Visual story" subtitle="First photo becomes your marketplace cover.">
                <div className="grid grid-cols-4 gap-2 sm:gap-3">
                  {images.map((img, index) => (
                    <div
                      key={index}
                      className={cn(
                        "group relative overflow-hidden rounded-2xl border border-border/55 bg-muted/30",
                        index === 0 ? "col-span-2 row-span-2 aspect-[3/4]" : "col-span-1 aspect-square",
                      )}
                    >
                      <img src={img.preview} alt={`Upload ${index + 1}`} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                      {index === 0 ? (
                        <span className="absolute left-2 top-2 rounded-full bg-[#0D0D0F]/85 px-2 py-0.5 text-[8px] font-semibold uppercase tracking-[0.16em] text-[#F6F3EE]">
                          Cover
                        </span>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#0D0D0F]/80 text-[#F6F3EE] backdrop-blur transition hover:bg-destructive"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  {images.length < 5 ? (
                    <label
                      className={cn(
                        "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[hsl(43_59%_63%/0.35)] bg-gradient-to-br from-[hsl(43_59%_63%/0.06)] to-transparent text-muted-foreground transition hover:border-[hsl(43_59%_63%/0.55)] hover:text-foreground",
                        images.length === 0 ? "col-span-4 aspect-[16/9] sm:aspect-[2/1]" : images.length === 1 ? "col-span-2 aspect-[3/4]" : "col-span-1 aspect-square",
                      )}
                    >
                      <ImagePlus className="h-7 w-7 text-[hsl(43_59%_55%)]" />
                      <span className="text-[10px] font-semibold uppercase tracking-[0.2em]">Add photos</span>
                      <span className="text-[10px] text-muted-foreground">{images.length}/5</span>
                      <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageUpload} />
                    </label>
                  ) : null}
                </div>
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Shield className="h-3.5 w-3.5 shrink-0" />
                  Natural light, full garment in frame. JPG, PNG or WEBP — max 5MB each.
                </p>
              </FormSection>

              <FormSection step="02" icon={FileText} title="Piece details" subtitle="Tell the story buyers need to trust your listing.">
                <div className="space-y-2">
                  <FieldLabel htmlFor="title" required>
                    Item title
                  </FieldLabel>
                  <Input
                    id="title"
                    placeholder="e.g., Maria B bridal lehenga — ivory gold"
                    className="h-11 rounded-xl border-border/55 bg-background/80"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <FieldLabel htmlFor="category" required>
                      Aisle / category
                    </FieldLabel>
                    <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                      <SelectTrigger id="category" className="h-11 rounded-xl border-border/55 bg-background/80">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        {LISTING_CATEGORIES.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <FieldLabel htmlFor="quantity" required>
                      Quantity
                    </FieldLabel>
                    <Input
                      id="quantity"
                      type="number"
                      min={1}
                      className="h-11 rounded-xl border-border/55 bg-background/80"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <FieldLabel required>Condition</FieldLabel>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {conditions.map((cond) => (
                      <button
                        key={cond.value}
                        type="button"
                        onClick={() => setFormData({ ...formData, condition: cond.value })}
                        className={cn(
                          "rounded-xl border px-4 py-3 text-left text-sm transition-all duration-300",
                          formData.condition === cond.value
                            ? "border-[hsl(43_59%_63%/0.5)] bg-gradient-to-br from-[#E4C88A]/20 via-background to-muted/30 shadow-[0_8px_24px_-12px_hsla(43,59%,45%,0.35)]"
                            : "border-border/55 bg-background/50 text-muted-foreground hover:border-border hover:text-foreground",
                        )}
                      >
                        <span className="block text-[10px] font-semibold uppercase tracking-[0.18em]">
                          {cond.value.replace("-", " ")}
                        </span>
                        <span className="mt-1 block text-xs leading-snug opacity-90">{cond.label.split(" - ")[1] || cond.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <FieldLabel htmlFor="description">Description</FieldLabel>
                  <Textarea
                    id="description"
                    placeholder="Fabric, fit, occasion worn, alterations, and why you're passing it on..."
                    className="min-h-[128px] rounded-xl border-border/55 bg-background/80 resize-y"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-2">
                    <FieldLabel htmlFor="brand">Brand</FieldLabel>
                    <Input
                      id="brand"
                      placeholder="Maria B, Sana Safinaz..."
                      className="h-11 rounded-xl border-border/55 bg-background/80"
                      value={formData.brand}
                      onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <FieldLabel htmlFor="size">Size</FieldLabel>
                    <Input
                      id="size"
                      placeholder="M, 38, Free size"
                      className="h-11 rounded-xl border-border/55 bg-background/80"
                      value={formData.size}
                      onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <FieldLabel htmlFor="color">Color</FieldLabel>
                    <Input
                      id="color"
                      placeholder="Ivory, emerald..."
                      className="h-11 rounded-xl border-border/55 bg-background/80"
                      value={formData.color}
                      onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    />
                  </div>
                </div>
              </FormSection>

              <FormSection step="03" icon={DollarSign} title="Value & reach" subtitle="Set fair pricing and where buyers can find you.">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <FieldLabel htmlFor="originalPrice">Original price (PKR)</FieldLabel>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">Rs.</span>
                      <Input
                        id="originalPrice"
                        type="number"
                        placeholder="50,000"
                        className="h-11 rounded-xl border-border/55 bg-background/80 pl-12"
                        value={formData.originalPrice}
                        onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <FieldLabel htmlFor="sellingPrice" required>
                      Your price (PKR)
                    </FieldLabel>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-medium text-[hsl(43_59%_48%)]">Rs.</span>
                      <Input
                        id="sellingPrice"
                        type="number"
                        placeholder="25,000"
                        className="h-11 rounded-xl border-[hsl(43_59%_63%/0.35)] bg-background/80 pl-12 font-medium"
                        value={formData.sellingPrice}
                        onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {discountPct > 0 ? (
                  <div className="flex items-center gap-3 rounded-2xl border border-[hsl(43_59%_63%/0.3)] bg-gradient-to-r from-[hsl(43_59%_63%/0.12)] to-transparent px-4 py-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0D0D0F] text-[#F6F3EE]">
                      <Tag className="h-4 w-4" />
                    </div>
                    <p className="text-sm">
                      <span className="font-semibold text-foreground">{discountPct}% off</span>
                      <span className="text-muted-foreground"> — compelling for sale campaigns</span>
                    </p>
                  </div>
                ) : null}

                <div className="space-y-2">
                  <FieldLabel htmlFor="location" required>
                    City
                  </FieldLabel>
                  <Select value={formData.location} onValueChange={(v) => setFormData({ ...formData, location: v })}>
                    <SelectTrigger id="location" className="h-11 rounded-xl border-border/55 bg-background/80">
                      <MapPin className="mr-2 h-4 w-4 shrink-0 text-[hsl(43_59%_55%)]" />
                      <SelectValue placeholder="Select your city" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl max-h-64">
                      {cities.map((city) => (
                        <SelectItem key={city} value={city}>
                          {city}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </FormSection>

              <FormSection step="—" icon={Tag} title="Campaign spotlight" subtitle="Optional — join an active editorial campaign.">
                {campaignsLoading ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading campaigns...
                  </div>
                ) : (
                  <>
                    <Select
                      value={formData.campaignId || "none"}
                      onValueChange={(v) => setFormData({ ...formData, campaignId: v === "none" ? "" : v })}
                    >
                      <SelectTrigger className="h-11 rounded-xl border-border/55 bg-background/80">
                        <SelectValue placeholder="Select campaign" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        <SelectItem value="none">No campaign</SelectItem>
                        {campaigns.map((campaign: any) => (
                          <SelectItem key={campaign.id || campaign._id} value={String(campaign.id || campaign._id)}>
                            {campaign.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {selectedCampaign ? (
                      <div className="rounded-2xl border border-border/50 bg-muted/25 p-4">
                        <p className="brand-serif text-lg">{selectedCampaign.title}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{selectedCampaign.subtitle}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Badge variant="outline" className="rounded-full text-[10px] uppercase tracking-[0.14em]">
                            Min {selectedCampaign.minDiscount || 0}% off
                          </Badge>
                          <Badge variant="outline" className="rounded-full text-[10px] uppercase tracking-[0.14em]">
                            {Array.isArray(selectedCampaign.categoryFilters) && selectedCampaign.categoryFilters.length > 0
                              ? selectedCampaign.categoryFilters.join(", ")
                              : "All aisles"}
                          </Badge>
                        </div>
                      </div>
                    ) : null}
                  </>
                )}
              </FormSection>

              <FormSection step="+" icon={Zap} title="Visibility boost" subtitle="Optional paid promotion — upload receipt after payment.">
                {promotionTiers.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">Loading promotion tiers...</p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-3">
                    {promotionTiers.map((tier: any, tierIdx: number) => {
                      const isSelected = selectedPromotionTier === tier.tier;
                      const hasReceipt = isSelected && promotionReceiptFile;
                      return (
                        <motion.button
                          key={tier.tier}
                          type="button"
                          onClick={() => handleTierSelection(tier.tier)}
                          whileHover={{ y: -3 }}
                          whileTap={{ scale: 0.98 }}
                          className={cn(
                            "relative rounded-2xl border p-5 text-left transition-all duration-300",
                            hasReceipt
                              ? "border-emerald-500/50 bg-emerald-500/5 ring-1 ring-emerald-500/30"
                              : isSelected
                                ? "border-[hsl(43_59%_63%/0.55)] bg-gradient-to-br from-[#E4C88A]/15 via-background to-transparent shadow-[0_12px_40px_-16px_hsla(43,59%,45%,0.4)]"
                                : "border-border/55 bg-background/40 hover:border-[hsl(43_59%_63%/0.35)]",
                            tierIdx === 1 && "sm:-translate-y-1",
                          )}
                        >
                          {isSelected ? (
                            <span
                              className={cn(
                                "absolute right-3 top-3 rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em]",
                                hasReceipt ? "bg-emerald-600 text-white" : "bg-[#0D0D0F] text-[#F6F3EE]",
                              )}
                            >
                              {hasReceipt ? "Receipt ok" : "Selected"}
                            </span>
                          ) : null}
                          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[hsl(43_59%_48%)]">{tier.tier}</p>
                          <p className="brand-serif mt-2 text-2xl">Rs. {tier.cost?.toLocaleString("en-PK")}</p>
                          <p className="mt-1 text-xs text-muted-foreground">{tier.days} days · one-time</p>
                          {tier.benefits?.length > 0 ? (
                            <ul className="mt-4 space-y-1.5 border-t border-border/40 pt-3">
                              {tier.benefits.slice(0, 3).map((benefit: string, idx: number) => (
                                <li key={idx} className="flex gap-2 text-[11px] text-muted-foreground">
                                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[hsl(43_59%_55%)]" />
                                  {benefit}
                                </li>
                              ))}
                            </ul>
                          ) : null}
                          {!isSelected ? (
                            <p className="mt-3 text-[10px] italic text-muted-foreground">Tap to add receipt</p>
                          ) : null}
                        </motion.button>
                      );
                    })}
                  </div>
                )}
              </FormSection>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  className="h-12 rounded-full border-border/60 px-8 text-[11px] uppercase tracking-[0.16em]"
                  onClick={() => navigate("/dashboard")}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="btn-shimmer-hover h-12 flex-1 overflow-hidden rounded-full px-10 text-[11px] uppercase tracking-[0.18em] sm:max-w-xs sm:flex-none"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Publishing...
                    </>
                  ) : (
                    <>
                      <Package className="mr-2 h-4 w-4" />
                      Publish listing
                    </>
                  )}
                </Button>
              </div>
            </div>

            <aside className="hidden lg:block">
              <div className="sticky top-[calc(var(--site-header-offset)+1.5rem)] space-y-4">
                <div className="glass-card overflow-hidden rounded-[1.75rem] border border-border/50 shadow-[var(--shadow-md)]">
                  <div className="relative aspect-[3/4] bg-muted/40">
                    {coverPreview ? (
                      <img src={coverPreview} alt="Preview" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-3 text-muted-foreground">
                        <Upload className="h-10 w-10 opacity-40" />
                        <p className="text-[10px] uppercase tracking-[0.2em]">Live preview</p>
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-transparent" />
                    {formData.condition ? (
                      <span className="absolute left-4 top-4 rounded-full border border-white/20 bg-[#0D0D0F]/90 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#F6F3EE]">
                        {formData.condition.replace("-", " ")}
                      </span>
                    ) : null}
                    {discountPct > 0 ? (
                      <span className="absolute right-4 top-4 rounded-full border border-brand-gold/35 bg-[#0D0D0F] px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#F6F3EE]">
                        −{discountPct}%
                      </span>
                    ) : null}
                  </div>
                  <div className="space-y-3 p-5">
                    {formData.brand ? (
                      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[hsl(43_59%_48%)]">{formData.brand}</p>
                    ) : null}
                    {formData.category ? (
                      <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{formData.category}</p>
                    ) : null}
                    <h3 className="brand-serif line-clamp-2 text-xl leading-snug">
                      {formData.title || "Your listing title"}
                    </h3>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-lg font-medium">
                        {formData.sellingPrice ? `Rs. ${Number(formData.sellingPrice).toLocaleString()}` : "Rs. —"}
                      </span>
                      {formData.originalPrice ? (
                        <span className="text-sm text-muted-foreground line-through">
                          Rs. {Number(formData.originalPrice).toLocaleString()}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                      {formData.location || "Select city"}
                    </p>
                  </div>
                </div>
                <div className="rounded-2xl border border-dashed border-[hsl(43_59%_63%/0.35)] bg-muted/20 p-4 text-center">
                  <Shield className="mx-auto h-5 w-5 text-[hsl(43_59%_55%)]" />
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Listings are moderated before going live. Complete every required field for fastest approval.
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <Dialog open={showReceiptUpload} onOpenChange={(open) => !open && cancelReceiptUpload()}>
        <DialogContent className="max-w-lg rounded-[1.75rem] border-border/55 bg-background/95 p-0 sm:max-w-md">
          <DialogHeader className="border-b border-border/40 px-6 py-5 text-left">
            <DialogTitle className="brand-serif flex items-center gap-2 text-2xl">
              <Camera className="h-5 w-5 text-[hsl(43_59%_55%)]" />
              Payment receipt
            </DialogTitle>
            <DialogDescription>
              Upload proof of payment for the <span className="font-medium text-foreground">{pendingTierSelection?.toUpperCase()}</span> boost tier.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 px-6 py-5">
            {promotionReceiptPreview ? (
              <div className="relative aspect-video overflow-hidden rounded-2xl border border-border/55 bg-muted/30">
                <img src={promotionReceiptPreview} alt="Receipt" className="h-full w-full object-contain" />
              </div>
            ) : (
              <label className="flex aspect-video cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-[hsl(43_59%_63%/0.35)] bg-muted/20 transition hover:border-[hsl(43_59%_63%/0.55)]">
                <Upload className="h-8 w-8 text-[hsl(43_59%_55%)]" />
                <span className="text-sm font-medium">Upload receipt image</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleReceiptUpload} />
              </label>
            )}
            {pendingTierSelection ? (
              (() => {
                const tierData = promotionTiers.find((t: any) => t.tier === pendingTierSelection);
                return tierData ? (
                  <div className="rounded-xl border border-border/50 bg-muted/25 p-4 text-sm">
                    <div className="flex justify-between py-1">
                      <span className="text-muted-foreground">Tier</span>
                      <span className="font-medium capitalize">{tierData.tier}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-muted-foreground">Duration</span>
                      <span>{tierData.days} days</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-muted-foreground">Cost</span>
                      <span className="font-medium">Rs. {tierData.cost?.toLocaleString("en-PK")}</span>
                    </div>
                  </div>
                ) : null;
              })()
            ) : null}
            <div className="flex gap-3 pb-1">
              <Button variant="outline" className="flex-1 rounded-full" onClick={cancelReceiptUpload}>
                Cancel
              </Button>
              <Button className="flex-1 rounded-full" onClick={confirmReceiptAndTier} disabled={!promotionReceiptFile}>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Confirm
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}