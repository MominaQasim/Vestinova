import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  Shield,
  Menu,
  X,
  BarChart3,
  Users,
  Package,
  BadgePercent,
  Flag,
  ShoppingBag,
  LogOut,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { adminAPI } from "@/lib/api";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export default function AdminListings() {
  const [, navigate] = useLocation();
  const { user, logout, isAdmin } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(false);
  const [listings, setListings] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [notes, setNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!user || !isAdmin) {
      navigate("/login");
      return;
    }
    loadListings();
  }, [user, isAdmin, navigate, filter]);

  const loadListings = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getListingsForReview({ moderationStatus: filter, page: 1, limit: 100 });
      if (response.success) {
        setListings(response.listings || []);
      } else {
        setListings([]);
      }
    } catch (error) {
      console.error("Failed to load listings for review", error);
      setListings([]);
    } finally {
      setLoading(false);
    }
  };

  const handleReview = async (id: string, decision: "approved" | "rejected") => {
    try {
      await adminAPI.reviewListing(id, {
        decision,
        note: notes[id] || "",
      });
      await loadListings();
    } catch (error) {
      console.error("Failed to review listing", error);
      alert("Failed to update listing review status");
    }
  };

  const filtered = listings.filter((listing) => {
    const q = search.toLowerCase();
    return (
      (listing.title || "").toLowerCase().includes(q) ||
      (listing.category || "").toLowerCase().includes(q) ||
      (listing.sellerSnapshot?.name || "").toLowerCase().includes(q)
    );
  });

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
            <Button variant="secondary" className="w-full justify-start gap-2">
              <Package className="h-5 w-5" />
              {sidebarOpen && <span>Listings Review</span>}
            </Button>
          </Link>
          <Link href="/admin/campaigns">
            <Button variant="ghost" className="w-full justify-start gap-2">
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
            <h1 className="text-2xl font-bold">Listings Review</h1>
            <p className="text-sm text-muted-foreground">Approve or reject seller listings before buyers can see them</p>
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
          <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
            <div className="flex-1 relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Search by title, category, seller..."
                className="pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={filter} onValueChange={(v) => setFilter(v as any)}>
              <SelectTrigger className="w-[220px]">
                <SelectValue placeholder="Filter status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending Review</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="all">All</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-60">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
            </div>
          ) : (
            <div className="grid gap-4">
              {filtered.map((listing) => (
                <Card key={listing._id}>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <CardTitle className="text-lg">{listing.title}</CardTitle>
                        <p className="text-sm text-muted-foreground mt-1">
                          Seller: {listing.sellerSnapshot?.name || "Unknown"} | Category: {listing.category} | City: {listing.city}
                        </p>
                      </div>
                      <Badge
                        variant={
                          listing.moderationStatus === "approved"
                            ? "default"
                            : listing.moderationStatus === "rejected"
                              ? "destructive"
                              : "outline"
                        }
                        className={listing.moderationStatus === "approved" ? "bg-green-500" : ""}
                      >
                        {listing.moderationStatus === "pending" ? (
                          <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> Pending</span>
                        ) : listing.moderationStatus === "approved" ? (
                          <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Approved</span>
                        ) : (
                          <span className="flex items-center gap-1"><XCircle className="h-3 w-3" /> Rejected</span>
                        )}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-4 gap-3">
                      {(listing.images || []).slice(0, 4).map((img: any, idx: number) => (
                        <img
                          key={idx}
                          src={img.url ? `http://localhost:5000${img.url}` : ""}
                          alt={`listing-${idx}`}
                          className="w-full h-32 rounded-lg object-cover border"
                        />
                      ))}
                    </div>

                    <p className="text-sm text-muted-foreground">{listing.description}</p>

                    <div className="grid md:grid-cols-4 gap-3 text-sm">
                      <div><span className="text-muted-foreground">Price:</span> Rs. {listing.price?.toLocaleString?.() || listing.price}</div>
                      <div><span className="text-muted-foreground">Condition:</span> {listing.condition}</div>
                      <div><span className="text-muted-foreground">Brand:</span> {listing.brand || "-"}</div>
                      <div><span className="text-muted-foreground">Size:</span> {listing.size || "-"}</div>
                    </div>

                    <Textarea
                      placeholder="Optional admin note for seller"
                      value={notes[listing._id] || listing.moderationNote || ""}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [listing._id]: e.target.value }))}
                    />

                    <div className="flex gap-3">
                      <Button
                        className="bg-green-600 hover:bg-green-700"
                        onClick={() => handleReview(listing._id, "approved")}
                      >
                        Approve
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={() => handleReview(listing._id, "rejected")}
                      >
                        Reject
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}

              {filtered.length === 0 && (
                <Card>
                  <CardContent className="p-12 text-center">
                    <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <h3 className="text-lg font-semibold mb-2">No listings found</h3>
                    <p className="text-muted-foreground">No listings matched your filters.</p>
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
