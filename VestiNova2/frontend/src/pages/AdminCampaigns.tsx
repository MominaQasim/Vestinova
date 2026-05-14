import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  Shield,
  Menu,
  X,
  BarChart3,
  Users,
  Package,
  Flag,
  ShoppingBag,
  LogOut,
  Search,
  Plus,
  Pencil,
  Trash2,
  BadgePercent,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Upload,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { adminAPI } from "@/lib/api";
import { LISTING_CATEGORIES } from "@/lib/listingCategories";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const campaignStatuses = ["all", "draft", "active", "scheduled", "ended"] as const;

const defaultForm = {
  title: "",
  slug: "",
  subtitle: "",
  description: "",
  backgroundGradient: "from-foreground via-primary to-accent",
  buttonLabel: "Shop Now",
  categoryFilters: "",
  minDiscount: "0",
  status: "active",
  startDate: "",
  endDate: "",
  sortOrder: "0",
};

export default function AdminCampaigns() {
  const [, navigate] = useLocation();
  const { user, logout, isAdmin } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [filter, setFilter] = useState<(typeof campaignStatuses)[number]>("all");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState(defaultForm);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState("");

  useEffect(() => {
    if (!user || !isAdmin) {
      navigate("/login");
      return;
    }
    loadCampaigns();
  }, [user, isAdmin, navigate, filter]);

  const loadCampaigns = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getCampaigns({ status: filter });
      const loadedCampaigns = (response as any).campaigns;
      if (response.success && Array.isArray(loadedCampaigns)) {
        setCampaigns(loadedCampaigns);
      } else {
        setCampaigns([]);
      }
    } catch (error) {
      console.error("Failed to load campaigns", error);
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setEditingId("");
    setForm(defaultForm);
    setSelectedCategory("");
    setBannerFile(null);
    setBannerPreview("");
  };

  const handleEdit = (campaign: any) => {
    setEditingId(String(campaign.id || campaign._id));
    setForm({
      title: campaign.title || "",
      slug: campaign.slug || "",
      subtitle: campaign.subtitle || "",
      description: campaign.description || "",
      backgroundGradient: campaign.backgroundGradient || "from-foreground via-primary to-accent",
      buttonLabel: campaign.buttonLabel || "Shop Now",
      categoryFilters: Array.isArray(campaign.categoryFilters) ? campaign.categoryFilters.join(", ") : "",
      minDiscount: String(campaign.minDiscount ?? 0),
      status: campaign.status || "draft",
      startDate: campaign.startDate ? String(campaign.startDate).slice(0, 10) : "",
      endDate: campaign.endDate ? String(campaign.endDate).slice(0, 10) : "",
      sortOrder: String(campaign.sortOrder ?? 0),
    });
    setBannerFile(null);
    setSelectedCategory("");
    setBannerPreview(campaign.bannerImage ? `http://localhost:5000${campaign.bannerImage}` : "");
  };

  const selectedCategories = useMemo(
    () => form.categoryFilters.split(",").map((category) => category.trim()).filter(Boolean),
    [form.categoryFilters]
  );

  const addCategoryFilter = (category: string) => {
    if (!category) {
      return;
    }

    const nextCategories = selectedCategories.includes(category)
      ? selectedCategories
      : [...selectedCategories, category];

    setForm((prev) => ({ ...prev, categoryFilters: nextCategories.join(", ") }));
    setSelectedCategory("");
  };

  const removeCategoryFilter = (categoryToRemove: string) => {
    const nextCategories = selectedCategories.filter((category) => category !== categoryToRemove);
    setForm((prev) => ({ ...prev, categoryFilters: nextCategories.join(", ") }));
  };

  const submitCampaign = async () => {
    if (!form.title.trim() || !form.subtitle.trim()) {
      alert("Title and subtitle are required.");
      return;
    }

    if (!editingId && !bannerFile) {
      alert("Campaign banner image is required.");
      return;
    }

    try {
      setSaving(true);
      const payload = new FormData();
      payload.append("title", form.title);
      payload.append("slug", form.slug);
      payload.append("subtitle", form.subtitle);
      payload.append("description", form.description);
      payload.append("backgroundGradient", form.backgroundGradient);
      payload.append("buttonLabel", form.buttonLabel);
      payload.append("categoryFilters", form.categoryFilters);
      payload.append("minDiscount", form.minDiscount);
      payload.append("status", form.status);
      payload.append("startDate", form.startDate);
      payload.append("endDate", form.endDate);
      payload.append("sortOrder", form.sortOrder);
      if (bannerFile) {
        payload.append("bannerImage", bannerFile);
      }

      const response = editingId
        ? await adminAPI.updateCampaign(editingId, payload)
        : await adminAPI.createCampaign(payload);

      if (!response.success) {
        throw new Error(response.message || "Failed to save campaign");
      }

      await loadCampaigns();
      resetForm();
    } catch (error: any) {
      alert(error.message || "Failed to save campaign");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (campaignId: string) => {
    if (!window.confirm("Delete this campaign?")) {
      return;
    }

    try {
      await adminAPI.deleteCampaign(campaignId);
      await loadCampaigns();
      if (editingId === campaignId) {
        resetForm();
      }
    } catch (error: any) {
      alert(error.message || "Failed to delete campaign");
    }
  };

  const handleStatusChange = async (campaign: any, nextStatus: string) => {
    try {
      const response = await adminAPI.updateCampaign(String(campaign.id || campaign._id), {
        ...campaign,
        status: nextStatus,
      });
      if (!response.success) {
        throw new Error(response.message || "Failed to update status");
      }
      await loadCampaigns();
    } catch (error: any) {
      alert(error.message || "Failed to update campaign status");
    }
  };

  const filteredCampaigns = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) {
      return campaigns;
    }

    return campaigns.filter((campaign) => {
      const fields = [campaign.title, campaign.slug, campaign.subtitle, campaign.description, ...(campaign.categoryFilters || [])];
      return fields.some((field) => String(field || "").toLowerCase().includes(term));
    });
  }, [campaigns, search]);

  const counts = useMemo(() => ({
    total: campaigns.length,
    active: campaigns.filter((campaign) => campaign.status === "active").length,
    scheduled: campaigns.filter((campaign) => campaign.status === "scheduled").length,
    draft: campaigns.filter((campaign) => campaign.status === "draft").length,
  }), [campaigns]);

  if (!user || !isAdmin) return null;

  return (
    <div className="min-h-screen bg-background flex">
      <aside className={`${sidebarOpen ? "w-64" : "w-20"} border-r bg-card transition-all duration-300 flex flex-col`}>
        <div className="h-16 flex items-center justify-between px-4 border-b">
          {sidebarOpen && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Shield className="h-5 w-5 text-white" />
              </div>
              <span className="font-bold bg-primary text-primary-foreground bg-clip-text text-transparent">
                Admin Panel
              </span>
            </div>
          )}
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <Link href="/admin">
            <Button variant="ghost" className="w-full justify-start gap-2">
              <BarChart3 className="h-5 w-5" />
              {sidebarOpen && <span>Dashboard</span>}
            </Button>
          </Link>
          <Link href="/admin/users">
            <Button variant="ghost" className="w-full justify-start gap-2">
              <Users className="h-5 w-5" />
              {sidebarOpen && <span>Users</span>}
            </Button>
          </Link>
          <Link href="/admin/listings">
            <Button variant="ghost" className="w-full justify-start gap-2">
              <Package className="h-5 w-5" />
              {sidebarOpen && <span>Listings</span>}
            </Button>
          </Link>
          <Link href="/admin/campaigns">
            <Button variant="secondary" className="w-full justify-start gap-2">
              <BadgePercent className="h-5 w-5" />
              {sidebarOpen && <span>Campaigns</span>}
            </Button>
          </Link>
          <Link href="/admin/reports">
            <Button variant="ghost" className="w-full justify-start gap-2">
              <Flag className="h-5 w-5" />
              {sidebarOpen && <span>Reports</span>}
            </Button>
          </Link>
        </nav>

        <div className="p-4 border-t space-y-2">
          <Link href="/">
            <Button variant="ghost" className="w-full justify-start gap-2">
              <ShoppingBag className="h-5 w-5" />
              {sidebarOpen && <span>View Site</span>}
            </Button>
          </Link>
          <Button variant="ghost" className="w-full justify-start gap-2 text-destructive" onClick={() => { logout(); navigate("/login"); }}>
            <LogOut className="h-5 w-5" />
            {sidebarOpen && <span>Logout</span>}
          </Button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col">
        <header className="h-16 border-b bg-card flex items-center justify-between px-6">
          <div>
            <h1 className="text-2xl font-bold">Campaigns</h1>
            <p className="text-sm text-muted-foreground">Create and publish sale campaigns for the storefront</p>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Badge className="gap-2 bg-primary text-primary-foreground">
              <Shield className="h-3 w-3" />
              Admin
            </Badge>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-auto space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Total</p><p className="text-2xl font-bold">{counts.total}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Active</p><p className="text-2xl font-bold text-green-500">{counts.active}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Scheduled</p><p className="text-2xl font-bold text-amber-500">{counts.scheduled}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Draft</p><p className="text-2xl font-bold text-slate-500">{counts.draft}</p></CardContent></Card>
          </div>

          <Card>
            <CardHeader>
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <CardTitle>{editingId ? "Edit Campaign" : "Create Campaign"}</CardTitle>
                  <p className="text-sm text-muted-foreground">Campaigns drive the homepage banners and sale filters</p>
                </div>
                {editingId && (
                  <Button variant="outline" onClick={resetForm}>Cancel Edit</Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="mb-2 text-sm font-medium">Title</p>
                  <Input value={form.title} onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))} placeholder="Summer Collection Sale" />
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium">Slug</p>
                  <Input value={form.slug} onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))} placeholder="summer-collection-sale" />
                </div>
              </div>
              <div>
                <p className="mb-2 text-sm font-medium">Subtitle</p>
                <Input value={form.subtitle} onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))} placeholder="Up to 70% off on designer wear" />
              </div>
              <div>
                <p className="mb-2 text-sm font-medium">Description</p>
                <Textarea value={form.description} onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))} placeholder="Optional campaign details" />
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="mb-2 text-sm font-medium">Banner Image</p>
                  <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/30 px-4 py-5 text-center hover:border-primary/60 hover:bg-secondary/60">
                    <Upload className="h-5 w-5 text-muted-foreground" />
                    <span className="text-sm font-medium">Upload campaign banner</span>
                    <span className="text-xs text-muted-foreground">PNG, JPG, WEBP up to 5MB</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        setBannerFile(file);
                        setBannerPreview(file ? URL.createObjectURL(file) : bannerPreview);
                      }}
                    />
                  </label>
                  {bannerPreview ? (
                    <div className="mt-3 overflow-hidden rounded-lg border">
                      <img src={bannerPreview} alt="Campaign banner preview" className="h-32 w-full object-cover" />
                    </div>
                  ) : null}
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium">Button Label</p>
                  <Input value={form.buttonLabel} onChange={(e) => setForm((prev) => ({ ...prev, buttonLabel: e.target.value }))} placeholder="Shop Now" />
                </div>
              </div>
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <p className="mb-2 text-sm font-medium">Gradient Class</p>
                  <Input value={form.backgroundGradient} onChange={(e) => setForm((prev) => ({ ...prev, backgroundGradient: e.target.value }))} placeholder="from-foreground via-primary to-accent" />
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium">Minimum Discount %</p>
                  <Input type="number" min="0" max="100" value={form.minDiscount} onChange={(e) => setForm((prev) => ({ ...prev, minDiscount: e.target.value }))} />
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium">Status</p>
                  <Select value={form.status} onValueChange={(value) => setForm((prev) => ({ ...prev, status: value }))}>
                    <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="scheduled">Scheduled</SelectItem>
                      <SelectItem value="ended">Ended</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <p className="mb-2 text-sm font-medium">Categories</p>
                  <div className="space-y-2">
                    <Select value={selectedCategory} onValueChange={addCategoryFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {LISTING_CATEGORIES.map((category) => (
                          <SelectItem key={category} value={category}>
                            {category}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="flex flex-wrap gap-2 min-h-10">
                      {selectedCategories.length > 0 ? selectedCategories.map((category) => (
                        <Badge key={category} variant="outline" className="gap-1">
                          {category}
                          <button
                            type="button"
                            className="rounded-full p-0.5 hover:bg-muted"
                            onClick={() => removeCategoryFilter(category)}
                            aria-label={`Remove ${category}`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      )) : (
                        <p className="text-xs text-muted-foreground">No category filter selected (applies to all categories).</p>
                      )}
                    </div>
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium">Start Date</p>
                  <Input type="date" value={form.startDate} onChange={(e) => setForm((prev) => ({ ...prev, startDate: e.target.value }))} />
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium">End Date</p>
                  <Input type="date" value={form.endDate} onChange={(e) => setForm((prev) => ({ ...prev, endDate: e.target.value }))} />
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="mb-2 text-sm font-medium">Sort Order</p>
                  <Input type="number" value={form.sortOrder} onChange={(e) => setForm((prev) => ({ ...prev, sortOrder: e.target.value }))} />
                </div>
                <div className="flex items-end">
                  <Button
                    className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                    onClick={submitCampaign}
                    disabled={saving}
                  >
                    {saving ? "Saving..." : editingId ? "Update Campaign" : "Create Campaign"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search campaigns"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={filter} onValueChange={(v) => setFilter(v as any)}>
              <SelectTrigger className="w-[220px]"><SelectValue placeholder="Filter status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="ended">Ended</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-60">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredCampaigns.map((campaign) => {
                const id = String(campaign.id || campaign._id);
                const isActive = campaign.status === "active";
                const StatusIcon = campaign.status === "active" ? CheckCircle2 : Clock3;

                return (
                  <Card key={id} className="hover:shadow-lg transition-shadow">
                    <CardContent className="p-6 space-y-4">
                      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <h3 className="text-xl font-semibold">{campaign.title}</h3>
                            <Badge variant={campaign.status === "active" ? "default" : "outline"} className={isActive ? "bg-green-500" : ""}>
                              <StatusIcon className="h-3 w-3 mr-1" />
                              <span className="ml-1 capitalize">{campaign.status}</span>
                            </Badge>
                            {Number(campaign.minDiscount || 0) > 0 && (
                              <Badge variant="outline" className="border-green-200 text-green-700">
                                {campaign.minDiscount}%+ off
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">{campaign.subtitle}</p>
                          <p className="mt-2 text-xs text-muted-foreground">Slug: {campaign.slug}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button variant="outline" size="sm" onClick={() => handleEdit(campaign)} className="gap-2">
                            <Pencil className="h-4 w-4" />
                            Edit
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleStatusChange(campaign, isActive ? "ended" : "active")} className="gap-2">
                            {isActive ? "End" : "Activate"}
                          </Button>
                          <Button variant="destructive" size="sm" onClick={() => handleDelete(id)} className="gap-2">
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </Button>
                        </div>
                      </div>

                      <div className="grid md:grid-cols-3 gap-3 text-sm">
                        <div className="rounded-lg border bg-muted/30 p-3">
                          <p className="text-muted-foreground">Categories</p>
                          <p className="font-semibold">{Array.isArray(campaign.categoryFilters) && campaign.categoryFilters.length > 0 ? campaign.categoryFilters.join(", ") : "All categories"}</p>
                        </div>
                        <div className="rounded-lg border bg-muted/30 p-3">
                          <p className="text-muted-foreground">Dates</p>
                          <p className="font-semibold">{campaign.startDate ? new Date(campaign.startDate).toLocaleDateString() : "Open"} - {campaign.endDate ? new Date(campaign.endDate).toLocaleDateString() : "Open"}</p>
                        </div>
                        <div className="rounded-lg border bg-muted/30 p-3">
                          <p className="text-muted-foreground">Campaign Style</p>
                          <p className="font-semibold truncate">{campaign.backgroundGradient || "Default"}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}

              {filteredCampaigns.length === 0 && (
                <Card>
                  <CardContent className="p-12 text-center">
                    <BadgePercent className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <h3 className="text-lg font-semibold mb-2">No campaigns found</h3>
                    <p className="text-muted-foreground">Create a campaign to open sale banners and sale filters on the storefront.</p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
