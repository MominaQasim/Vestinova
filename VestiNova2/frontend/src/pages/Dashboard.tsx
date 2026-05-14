import { useLocation } from "wouter";

import { useState, useEffect, useMemo, useCallback } from "react";
import { Link, useLocation as useWouterLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { userAPI, listingAPI, orderAPI, savedItemAPI, conversationAPI, reviewAPI, reportAPI } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

function LogoutButton() {
  const { logout } = useAuth();
  const [, navigate] = useWouterLocation();
  
  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <Button 
      variant="ghost" 
      className="w-full justify-start gap-2" 
      data-testid="button-logout"
      onClick={handleLogout}
    >
      <LogOut className="h-4 w-4" />
      Sign Out
    </Button>
  );
}
import { 
  Package, 
  Bell, 
  Settings, 
  Plus,
  TrendingUp,
  TrendingDown,
  MoreVertical,
  Trash2,
  Edit,
  Eye,
  Clock,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  User,
  LogOut,
  ChevronRight,
  ShoppingBag,
  Heart,
  MessageCircle,
  Star,
  Mail,
  Camera,
  Lock,
  Save
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { Header } from "@/components/Header";
import { formatPrice } from "@/lib/carData";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { campaignAPI } from "@/lib/api";
import { cn } from "@/lib/utils";

type SettingsState = {
  notificationPreferences: {
    email: boolean;
    messages: boolean;
    marketing: boolean;
  };
  privacySettings: {
    profileVisibility: "public" | "private";
    showOnlineStatus: boolean;
  };
};

const createDefaultSettings = (): SettingsState => ({
  notificationPreferences: {
    email: true,
    messages: true,
    marketing: false,
  },
  privacySettings: {
    profileVisibility: "public",
    showOnlineStatus: true,
  },
});

const mergeSettings = (settings?: Partial<SettingsState> | null): SettingsState => ({
  notificationPreferences: {
    email: settings?.notificationPreferences?.email ?? true,
    messages: settings?.notificationPreferences?.messages ?? true,
    marketing: settings?.notificationPreferences?.marketing ?? false,
  },
  privacySettings: {
    profileVisibility: settings?.privacySettings?.profileVisibility ?? "public",
    showOnlineStatus: settings?.privacySettings?.showOnlineStatus ?? true,
  },
});

const sidebarItems = [
  { icon: BarChart3, label: "Overview", href: "/dashboard", active: true },
  { icon: Package, label: "My Listings", href: "/dashboard" },
  { icon: ShoppingBag, label: "My Purchases", href: "/dashboard" },
  { icon: Heart, label: "Saved Items", href: "/dashboard" },
  { icon: AlertCircle, label: "Reports", href: "/dashboard" },
  { icon: MessageCircle, label: "Messages", href: "/dashboard" },
  { icon: User, label: "Edit Profile", href: "/dashboard/EditProfile" },

  { icon: Settings, label: "Settings", href: "/dashboard" },
];

export default function Dashboard() {
  const [location] = useLocation();
  const [, navigate] = useWouterLocation();
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"listings" | "purchases" | "sales" | "saved" | "reports" | "messages" | "profile" | "settings">("listings");
  const [listings, setListings] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [salesOrders, setSalesOrders] = useState<any[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [receivedReviews, setReceivedReviews] = useState<any[]>([]);
  const [savedItems, setSavedItems] = useState<any[]>([]);
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<string>("");
  const [messages, setMessages] = useState<any[]>([]);
  const [messageText, setMessageText] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [submittingReviewOrderId, setSubmittingReviewOrderId] = useState("");
  const [givenReviewOrderIds, setGivenReviewOrderIds] = useState<Set<string>>(new Set());
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [reviewOrderId, setReviewOrderId] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewTargetName, setReviewTargetName] = useState("");
  const [reviewTargetRole, setReviewTargetRole] = useState<"seller" | "buyer">("seller");
  const [reviewItemTitle, setReviewItemTitle] = useState("");
  const [editListingDialogOpen, setEditListingDialogOpen] = useState(false);
  const [editingListingId, setEditingListingId] = useState("");
  const [savingListingEdit, setSavingListingEdit] = useState(false);
  const [deletingListingId, setDeletingListingId] = useState("");
  const [editListingForm, setEditListingForm] = useState({
    title: "",
    description: "",
    category: "",
    city: "",
    price: "",
    availableQuantity: "",
  });
  const [activity, setActivity] = useState<any>(null);
  
  // Profile editing state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileData, setProfileData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    location: user?.location || "",
    bio: user?.bio || "",
    avatar: user?.profilePhoto || "",
  });
  const [settingsData, setSettingsData] = useState<SettingsState>(createDefaultSettings());
  const [savingSettings, setSavingSettings] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [deleteAccountConfirmText, setDeleteAccountConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const getListingDiscount = useCallback((listing: any) => {
    const originalPrice = Number(listing.originalPrice || 0);
    const price = Number(listing.price || 0);

    if (!originalPrice || originalPrice <= price) {
      return 0;
    }

    return Math.round((1 - price / originalPrice) * 100);
  }, []);

  const salesSummaryByListing = useMemo(
    () =>
      salesOrders.reduce((summaryMap, order: any) => {
        const listingId = String(order?.listing || order?.itemSnapshot?.listingId || "");
        if (!listingId) {
          return summaryMap;
        }

        const quantity = Number(order?.itemSnapshot?.quantity || 1);
        const unitPrice = Number(order?.itemSnapshot?.price || 0);
        const totalPrice = Number.isFinite(Number(order?.itemSnapshot?.totalPrice))
          ? Number(order.itemSnapshot.totalPrice)
          : unitPrice * quantity;
        const buyerName = order?.buyer?.name || "Buyer";

        if (!summaryMap[listingId]) {
          summaryMap[listingId] = {
            soldQuantity: 0,
            revenue: 0,
            orders: 0,
            buyers: [] as string[],
          };
        }

        summaryMap[listingId].soldQuantity += quantity;
        summaryMap[listingId].revenue += totalPrice;
        summaryMap[listingId].orders += 1;
        if (!summaryMap[listingId].buyers.includes(buyerName)) {
          summaryMap[listingId].buyers.push(buyerName);
        }

        return summaryMap;
      }, {} as Record<string, { soldQuantity: number; revenue: number; orders: number; buyers: string[] }>),
    [salesOrders],
  );

  const getMatchingCampaigns = useCallback(
    (listing: any) => {
      const discount = getListingDiscount(listing);
      if (discount <= 0) return [];

      return campaigns.filter((campaign: any) => {
        const minimumDiscount = Number(campaign.minDiscount || 0);
        const categoryFilters = Array.isArray(campaign.categoryFilters) ? campaign.categoryFilters : [];
        const matchesCategory = categoryFilters.length === 0 || categoryFilters.includes(listing.category);
        return discount >= minimumDiscount && matchesCategory;
      });
    },
    [campaigns, getListingDiscount],
  );

  const saleListings = useMemo(
    () => listings.filter((listing) => getListingDiscount(listing) > 0),
    [listings, getListingDiscount],
  );

  const totalSaleSavings = useMemo(
    () =>
      saleListings.reduce((total, listing) => {
        const originalPrice = Number(listing.originalPrice || 0);
        const price = Number(listing.price || 0);
        const quantity = Math.max(Number(listing.availableQuantity || 1), 1);
        return total + Math.max(originalPrice - price, 0) * quantity;
      }, 0),
    [saleListings],
  );

  const stats = useMemo(
    () => [
      {
        label: "Active Listings",
        value: activity?.listings?.active ?? listings.filter((l) => l.status === "active").length,
        icon: Package,
        color: "text-primary",
        bg: "bg-secondary/60",
      },
      {
        label: "Total Sales",
        value: `Rs. ${salesOrders
          .reduce((acc, order) => {
            const totalPrice = Number(order?.itemSnapshot?.totalPrice);
            if (Number.isFinite(totalPrice)) {
              return acc + totalPrice;
            }

            const price = Number(order?.itemSnapshot?.price || 0);
            const quantity = Number(order?.itemSnapshot?.quantity || 1);
            return acc + price * quantity;
          }, 0)
          .toLocaleString()}`,
        icon: TrendingUp,
        color: "text-green-500",
        bg: "bg-green-500/10",
      },
      {
        label: "On Sale",
        value: saleListings.length,
        icon: TrendingDown,
        color: "text-orange-500",
        bg: "bg-orange-500/10",
      },
      {
        label: "Messages",
        value: activity?.messages?.unread ?? 0,
        icon: MessageCircle,
        color: "text-primary",
        bg: "bg-secondary/60",
      },
      {
        label: "Seller Rating",
        value: (() => {
          if (receivedReviews.length === 0) {
            return "No reviews";
          }

          const avg =
            receivedReviews.reduce((acc, review) => acc + Number(review.rating || 0), 0) / receivedReviews.length;
          return `${avg.toFixed(1)} / 5 (${receivedReviews.length})`;
        })(),
        icon: Star,
        color: "text-amber-500",
        bg: "bg-amber-500/10",
      },
    ],
    [activity, listings, salesOrders, saleListings, receivedReviews],
  );

  const getReportReasonLabel = (reason: string) => {
    switch (reason) {
      case "fraud":
        return "Fraud";
      case "counterfeit":
        return "Counterfeit";
      case "abuse":
        return "Abuse";
      case "spam":
        return "Spam";
      default:
        return "Other";
    }
  };

  const getReportStatusLabel = (status: string) => {
    switch (status) {
      case "in-review":
        return "In Review";
      case "resolved":
        return "Resolved";
      case "dismissed":
        return "Dismissed";
      default:
        return "Open";
    }
  };

  const getReportStatusClass = (status: string) => {
    switch (status) {
      case "resolved":
        return "bg-green-100 text-green-700 border-green-200";
      case "dismissed":
        return "bg-slate-100 text-slate-700 border-slate-200";
      case "in-review":
        return "bg-amber-100 text-amber-700 border-amber-200";
      default:
        return "bg-red-100 text-red-700 border-red-200";
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "messages") {
      setActiveTab("messages");
    } else if (params.get("tab") === "reports") {
      setActiveTab("reports");
    }
  }, [location]);

  // Fetch dashboard data in two waves: core seller shell first, then secondary tabs (faster first paint).
  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    (async () => {
      try {
        const [
          profileResponse,
          listingsResponse,
          activityResponse,
          salesResponse,
          receivedReviewsResponse,
          campaignsResponse,
        ] = await Promise.all([
          userAPI.getProfile(),
          listingAPI.getMyListings(),
          userAPI.getActivity(),
          orderAPI.getMySales(),
          reviewAPI.getMyReceivedReviews(),
          campaignAPI.getActiveCampaigns(),
        ]);

        if (cancelled) return;

        if (profileResponse.success && profileResponse.user) {
          setProfileData({
            name: profileResponse.user.name || "",
            email: profileResponse.user.email || "",
            phone: profileResponse.user.phone || "",
            location: profileResponse.user.location || "",
            bio: profileResponse.user.bio || "",
            avatar: profileResponse.user.profilePhoto || "",
          });
          setSettingsData(mergeSettings(profileResponse.user.settings));
        }
        if (listingsResponse.success && Array.isArray(listingsResponse.listings)) {
          setListings(
            listingsResponse.listings
              .filter((listing: any) => listing.status !== "deleted")
              .map((listing: any) => ({
                id: listing.id,
                title: listing.title,
                image: listing.images?.[0]?.url ? `http://localhost:5000${listing.images[0].url}` : "",
                category: listing.category,
                status: listing.status,
                moderationStatus: listing.moderationStatus,
                moderationNote: listing.moderationNote,
                views: listing.viewsCount || 0,
                likes: listing.favoritesCount || 0,
                messages: 0,
                price: listing.price || 0,
                description: listing.description || "",
                city: listing.city || "",
                availableQuantity: Number(listing.availableQuantity || 0),
                originalPrice: listing.originalPrice || listing.price || 0,
              })),
          );
        }

        if (activityResponse.success) {
          setActivity(activityResponse.activity || null);
        }

        if (salesResponse.success && Array.isArray(salesResponse.orders)) {
          setSalesOrders(salesResponse.orders);
        }

        if (receivedReviewsResponse.success && Array.isArray(receivedReviewsResponse.reviews)) {
          setReceivedReviews(receivedReviewsResponse.reviews);
        }

        if (campaignsResponse.success && Array.isArray(campaignsResponse.campaigns)) {
          setCampaigns(campaignsResponse.campaigns);
        } else {
          setCampaigns([]);
        }

        Promise.all([
          orderAPI.getMyPurchases(),
          savedItemAPI.getMySavedListings(),
          reviewAPI.getMyGivenReviews(),
          reportAPI.getMyReports(),
          conversationAPI.getConversations(),
        ])
          .then(
            ([purchasesResponse, savedResponse, givenReviewsResponse, reportsResponse, conversationsResponse]) => {
              if (cancelled) return;

              if (purchasesResponse.success && Array.isArray(purchasesResponse.orders)) {
                setPurchases(
                  purchasesResponse.orders.map((order: any) => ({
                    id: order.id,
                    title: order.itemSnapshot?.title || "Item",
                    image: order.itemSnapshot?.coverImage
                      ? `http://localhost:5000${order.itemSnapshot.coverImage}`
                      : "",
                    seller: order.seller?.name || "Seller",
                    price: order.itemSnapshot?.price || 0,
                    quantity: Number(order.itemSnapshot?.quantity || 1),
                    totalPrice: Number(order.itemSnapshot?.totalPrice || order.itemSnapshot?.price || 0),
                    status: order.status,
                    purchasedAt: order.createdAt ? new Date(order.createdAt).toLocaleDateString() : "-",
                  })),
                );
              }

              if (savedResponse?.success && Array.isArray(savedResponse.listings)) {
                setSavedItems(
                  savedResponse.listings.map((item: any) => ({
                    id: item.id,
                    title: item.title,
                    image: item.images?.[0]?.url ? `http://localhost:5000${item.images[0].url}` : "",
                    seller: item.sellerSnapshot?.name || "Seller",
                    price: Number(item.price || 0),
                    likes: Number(item.favoritesCount || 0),
                  })),
                );
              } else {
                setSavedItems([]);
              }

              if (givenReviewsResponse.success && Array.isArray(givenReviewsResponse.reviews)) {
                const orderIds = new Set<string>();
                givenReviewsResponse.reviews.forEach((review: any) => {
                  if (review?.order) {
                    orderIds.add(String(review.order));
                  }
                });
                setGivenReviewOrderIds(orderIds);
              }

              if (reportsResponse.success && Array.isArray(reportsResponse.reports)) {
                setReports(reportsResponse.reports);
              } else {
                setReports([]);
              }

              if (conversationsResponse.success && Array.isArray(conversationsResponse.conversations)) {
                const data = conversationsResponse.conversations as any[];
                setConversations(data);
                if (data.length > 0) {
                  setSelectedConversationId((prev) => prev || data[0].id);
                }
              }
            },
          )
          .catch((error) => {
            console.error("Dashboard secondary fetch:", error);
          });
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleSaveSettings = async () => {
    try {
      setSavingSettings(true);
      const response = await userAPI.updateSettings(settingsData);

      if (!response.success) {
        throw new Error(response.message || "Unable to save settings");
      }

      await refreshUser({ silent: true });
      toast({
        title: "Settings saved",
        description: "Your notification and privacy preferences were updated.",
      });
    } catch (error: any) {
      toast({
        title: "Could not save settings",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleDeleteAccount = async () => {
    try {
      setDeletingAccount(true);
      const response = await userAPI.deleteAccount();

      if (!response.success) {
        throw new Error(response.message || "Unable to delete account");
      }

      await refreshUser({ silent: true });
      toast({
        title: "Account deleted",
        description: "Your account and related data have been removed.",
      });
      navigate("/login");
    } catch (error: any) {
      toast({
        title: "Delete failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setDeletingAccount(false);
      setDeleteAccountOpen(false);
      setDeleteAccountConfirmText("");
    }
  };

  useEffect(() => {
    const loadMessages = async () => {
      if (!selectedConversationId) {
        setMessages([]);
        return;
      }

      try {
        const response = await conversationAPI.getMessages(selectedConversationId);
        if (response.success && Array.isArray(response.messages)) {
          setMessages(response.messages);
        }
        await conversationAPI.markAsRead(selectedConversationId);
      } catch (error) {
        console.error("Error fetching messages:", error);
      }
    };

    if (activeTab === "messages") {
      loadMessages();
    }
  }, [selectedConversationId, activeTab]);

  const handleSendMessage = async () => {
    if (!selectedConversationId || !messageText.trim()) return;

    try {
      setSendingMessage(true);
      const response = await conversationAPI.sendMessage(selectedConversationId, messageText.trim());
      if (response.success) {
        setMessageText("");
        const refreshed = await conversationAPI.getMessages(selectedConversationId);
        if (refreshed.success && Array.isArray(refreshed.messages)) {
          setMessages(refreshed.messages);
        }
      }
    } catch (error: any) {
      alert(error.message || "Failed to send message");
    } finally {
      setSendingMessage(false);
    }
  };

  const openReviewDialog = (orderId: string, targetName: string, targetRole: "seller" | "buyer", itemTitle: string) => {
    setReviewOrderId(orderId);
    setReviewTargetName(targetName || "User");
    setReviewTargetRole(targetRole);
    setReviewItemTitle(itemTitle || "Item");
    setReviewRating(5);
    setReviewComment("");
    setReviewDialogOpen(true);
  };

  const handleLeaveReview = async () => {
    if (!reviewOrderId) return;

    if (!Number.isInteger(reviewRating) || reviewRating < 1 || reviewRating > 5) {
      alert("Please select a rating from 1 to 5 stars.");
      return;
    }

    if (reviewComment.trim().length > 0 && reviewComment.trim().length < 10) {
      alert("Please write at least 10 characters, or leave the comment empty.");
      return;
    }

    try {
      setSubmittingReviewOrderId(reviewOrderId);
      const response = await reviewAPI.createReview({
        orderId: reviewOrderId,
        rating: reviewRating,
        comment: reviewComment.trim(),
      });

      if (!response.success) {
        throw new Error(response.message || "Failed to submit review");
      }

      setGivenReviewOrderIds((prev) => {
        const next = new Set(prev);
        next.add(reviewOrderId);
        return next;
      });
      setReviewDialogOpen(false);
      setReviewOrderId("");
      setReviewComment("");
      alert("Review submitted. Thanks for your feedback.");
    } catch (error: any) {
      alert(error.message || "Failed to submit review");
    } finally {
      setSubmittingReviewOrderId("");
    }
  };

  const toggleListingStatus = async (id: string) => {
    const listing = listings.find((l) => String(l.id) === String(id));
    if (!listing || listing.status === "sold") return;

    const nextStatus = listing.status === "active" ? "paused" : "active";

    try {
      const response = await listingAPI.updateListingStatus(String(id), nextStatus);
      if (!response.success) {
        throw new Error(response.message || "Failed to update listing status");
      }

      setListings((prev) =>
        prev.map((item) => (String(item.id) === String(id) ? { ...item, status: nextStatus } : item))
      );
    } catch (error: any) {
      alert(error.message || "Failed to update listing status");
    }
  };

  const handleEditListing = (listing: any) => {
    setEditingListingId(String(listing.id));
    setEditListingForm({
      title: listing.title || "",
      description: listing.description || "",
      category: listing.category || "",
      city: listing.city || "",
      price: String(listing.price || ""),
      availableQuantity: String(Number(listing.availableQuantity || 0)),
    });
    setEditListingDialogOpen(true);
  };

  const submitListingEdit = async () => {
    if (!editingListingId) return;

    try {
      setSavingListingEdit(true);
      const payload = {
        title: editListingForm.title.trim(),
        description: editListingForm.description.trim(),
        category: editListingForm.category.trim(),
        city: editListingForm.city.trim(),
        price: Number(editListingForm.price),
        availableQuantity: Number(editListingForm.availableQuantity),
      };

      const response = await listingAPI.updateListing(editingListingId, payload);
      if (!response.success || !response.listing) {
        throw new Error(response.message || "Failed to update listing");
      }

      const updated = response.listing;
      setListings((prev) =>
        prev.map((listing) =>
          String(listing.id) === editingListingId
            ? {
                ...listing,
                title: updated.title,
                description: updated.description,
                category: updated.category,
                city: updated.city,
                price: updated.price,
                availableQuantity: Number(updated.availableQuantity || 0),
                moderationStatus: updated.moderationStatus,
                moderationNote: updated.moderationNote,
                status: updated.status,
              }
            : listing
        )
      );

      setEditListingDialogOpen(false);
      setEditingListingId("");
    } catch (error: any) {
      alert(error.message || "Failed to update listing");
    } finally {
      setSavingListingEdit(false);
    }
  };

  const handleDeleteListing = async (id: string) => {
    if (!window.confirm("Delete this listing? This will remove it from marketplace.")) {
      return;
    }

    try {
      setDeletingListingId(String(id));
      const response = await listingAPI.deleteListing(String(id));
      if (!response.success) {
        throw new Error(response.message || "Failed to delete listing");
      }

      setListings((prev) => prev.filter((listing) => String(listing.id) !== String(id)));
    } catch (error: any) {
      alert(error.message || "Failed to delete listing");
    } finally {
      setDeletingListingId("");
    }
  };

  const handleToggleSavedItem = async (listingId: string) => {
    try {
      const response = await savedItemAPI.toggleSavedListing(String(listingId));
      if (!response.success) {
        throw new Error(response.message || "Failed to update saved item");
      }

      if (!response.isSaved) {
        setSavedItems((prev) => prev.filter((item) => String(item.id) !== String(listingId)));
      }
    } catch (error: any) {
      alert(error.message || "Failed to update saved item");
    }
  };

  const handleSaveProfile = async () => {
    try {
      const formData = new FormData();
      formData.append('name', profileData.name);
      formData.append('email', profileData.email);
      if (profileData.phone) formData.append('phone', profileData.phone);
      if (profileData.location) formData.append('location', profileData.location);
      if (profileData.bio) formData.append('bio', profileData.bio);

      const response = await userAPI.updateProfile(formData);
      if (response.success) {
        setIsEditingProfile(false);
        await refreshUser({ silent: true });
        alert("Profile updated successfully!");
      } else {
        alert(response.message || "Failed to update profile");
      }
    } catch (error: any) {
      alert(error.message || "Failed to update profile");
    }
  };

  const handleChangePassword = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      alert("Passwords do not match!");
      return;
    }
    try {
      const response = await userAPI.requestPasswordChange();
      if (response.success) {
        alert("Password change request sent to your email!");
        setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
      } else {
        alert(response.message || "Failed to send password change request");
      }
    } catch (error: any) {
      alert(error.message || "Failed to send password change request");
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const formData = new FormData();
      formData.append('profilePhoto', file);
      formData.append('name', profileData.name);
      formData.append('email', profileData.email);
      if (profileData.phone) formData.append('phone', profileData.phone);
      if (profileData.location) formData.append('location', profileData.location);
      if (profileData.bio) formData.append('bio', profileData.bio);

      userAPI.updateProfile(formData).then((response) => {
        if (response.success) {
          refreshUser({ silent: true });
          alert("Profile photo updated successfully!");
        }
      });
    }
  };

  const sidebarStyle = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <div className="min-h-screen bg-background">
      <Header isLoggedIn />

      <SidebarProvider style={sidebarStyle as React.CSSProperties}>
        <div className="flex min-h-screen w-full flex-1 pt-[7.25rem] md:pt-[8.25rem]">
          <Sidebar className="border-r border-border/55 bg-sidebar/85 backdrop-blur-xl">
            <SidebarHeader className="border-b border-border/40 p-5">
              <div className="flex items-center gap-3 rounded-2xl border border-border/50 bg-card/60 p-2 pr-3">
                <Avatar className="h-11 w-11 ring-2 ring-background shadow-sm">
                  <AvatarImage src={user?.profilePhoto ? `http://localhost:5000${user.profilePhoto}` : ""} />
                  <AvatarFallback className="bg-primary text-white">
                    {user?.name?.split(' ').map(n => n[0]).join('') || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 overflow-hidden">
                  <p className="truncate font-serif text-[15px] font-medium tracking-wide">{user?.name || "User"}</p>
                  <p className="truncate text-xs text-muted-foreground">{user?.email || ""}</p>
                </div>
              </div>
            </SidebarHeader>
            
            <SidebarContent className="px-2 py-2">
              <SidebarGroup>
                <SidebarGroupLabel className="px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Studio
                </SidebarGroupLabel>
                <SidebarGroupContent>
  <SidebarMenu>
    {sidebarItems.map((item) => (
      <SidebarMenuItem key={item.label}>
        <SidebarMenuButton
          asChild
          isActive={
            (item.label === "Overview" && activeTab === "listings") ||
            (item.label === "My Listings" && activeTab === "listings") ||
            (item.label === "My Purchases" && activeTab === "purchases") ||
            (item.label === "Saved Items" && activeTab === "saved") ||
            (item.label === "Reports" && activeTab === "reports") ||
            (item.label === "Messages" && activeTab === "messages") ||
            (item.label === "Settings" && activeTab === "settings")
          }
          data-testid={`link-sidebar-${item.label
            .toLowerCase()
            .replace(/\s/g, "-")}`}
        >
          <button
            onClick={() => {
              if (item.label === "Overview" || item.label === "My Listings") {
                setActiveTab("listings");
              } else if (item.label === "My Purchases") {
                setActiveTab("purchases");
              } else if (item.label === "Saved Items") {
                setActiveTab("saved");
              } else if (item.label === "Reports") {
                setActiveTab("reports");
              } else if (item.label === "Messages") {
                setActiveTab("messages");
              } else if (item.label === "Settings") {
                setActiveTab("settings");
              } else if (item.label === "Edit Profile") {
                window.location.href = "/dashboard/edit-profile";
              }
            }}
          >
            <item.icon className="h-4 w-4" />
            <span>{item.label}</span>
          </button>
        </SidebarMenuButton>
      </SidebarMenuItem>
    ))}
  </SidebarMenu>
</SidebarGroupContent>

              </SidebarGroup>
            </SidebarContent>

            <SidebarFooter className="p-4 border-t">
              <LogoutButton />
            </SidebarFooter>
          </Sidebar>

          <main className="flex-1 overflow-auto bg-gradient-to-b from-background via-background to-muted/15">
            <div className="p-5 md:p-8 lg:p-10">
              {/* Header */}
              <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-muted-foreground">
                    Seller studio
                  </p>
                  <h1 className="font-serif mt-3 text-3xl font-normal tracking-tight text-balance md:text-[2.35rem]">
                    Welcome back, {user?.name?.split(" ")[0] || "User"}
                  </h1>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground md:text-[15px]">
                    Curate listings, follow conversations, and track sales from one calm workspace.
                  </p>
                </div>
                <Link href="/sell">
                  <Button
                    className="h-11 gap-2 rounded-full px-6 text-xs font-medium uppercase tracking-[0.16em]"
                    variant="default"
                    data-testid="button-new-listing"
                  >
                    <Plus className="h-4 w-4" />
                    List New Item
                  </Button>
                </Link>
              </div>

              {/* Stats */}
              <div className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
                {stats.map((stat, index) => (
                  <Card
                    key={stat.label}
                    data-testid={`card-stat-${stat.label.toLowerCase().replace(/\s/g, "-")}`}
                    className="overflow-hidden rounded-2xl border-border/50 bg-card/90 shadow-[var(--shadow-2xs)] backdrop-blur-sm transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[var(--shadow-sm)]"
                  >
                    <CardContent className="p-5 md:p-6">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                            {stat.label}
                          </p>
                          <p className="mt-2 text-2xl font-semibold tracking-tight" data-testid={`stat-value-${index}`}>
                            {stat.value}
                          </p>
                        </div>
                        <div
                          className={cn(
                            "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-border/40 bg-background/60",
                            stat.bg,
                          )}
                        >
                          <stat.icon className={cn("h-5 w-5", stat.color)} />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {saleListings.length > 0 && (
                <Card className="mb-10 overflow-hidden rounded-2xl border-border/50 bg-gradient-to-r from-secondary/50 via-card/90 to-accent/25 shadow-[var(--shadow-xs)] backdrop-blur-sm">
                  <CardContent className="flex flex-col gap-5 p-6 md:flex-row md:items-center md:justify-between md:p-8">
                    <div>
                      <Badge className="mb-3 rounded-full border border-primary/20 bg-primary/90 text-[10px] font-semibold uppercase tracking-[0.2em] text-primary-foreground">
                        Active promotions
                      </Badge>
                      <h2 className="font-serif text-xl font-normal tracking-tight md:text-2xl">
                        Your sale-ready listings are live
                      </h2>
                      <p className="text-muted-foreground max-w-2xl">
                        Items with an original price automatically show up as sale listings across the marketplace and category pages.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <div className="rounded-xl border bg-background/80 px-4 py-3 min-w-[140px]">
                        <p className="text-xs text-muted-foreground">Sale items</p>
                        <p className="text-lg font-bold">{saleListings.length}</p>
                      </div>
                      <div className="rounded-xl border bg-background/80 px-4 py-3 min-w-[180px]">
                        <p className="text-xs text-muted-foreground">Potential savings</p>
                        <p className="text-lg font-bold">Rs. {totalSaleSavings.toLocaleString()}</p>
                      </div>
                      <Link href="/categories?sale=discounted">
                        <Button className="h-full bg-primary text-primary-foreground hover:bg-primary/90">
                          View Sale Collection
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Tabs */}
              <div className="mb-8 flex flex-wrap gap-2 rounded-2xl border border-border/50 bg-muted/25 p-1.5 shadow-inner backdrop-blur-sm">
                <Button
                  variant={activeTab === "listings" ? "default" : "ghost"}
                  onClick={() => setActiveTab("listings")}
                  className={cn(
                    "h-10 gap-2 rounded-xl px-4 text-xs font-medium uppercase tracking-[0.12em]",
                    activeTab === "listings" ? "shadow-[var(--shadow-2xs)]" : "text-muted-foreground",
                  )}
                  data-testid="tab-listings"
                >
                  <Package className="h-4 w-4" />
                  My Listings
                </Button>
                <Button
                  variant={activeTab === "purchases" ? "default" : "ghost"}
                  onClick={() => setActiveTab("purchases")}
                  className={cn(
                    "h-10 gap-2 rounded-xl px-4 text-xs font-medium uppercase tracking-[0.12em]",
                    activeTab === "purchases" ? "shadow-[var(--shadow-2xs)]" : "text-muted-foreground",
                  )}
                  data-testid="tab-purchases"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Purchases
                </Button>
                <Button
                  variant={activeTab === "sales" ? "default" : "ghost"}
                  onClick={() => setActiveTab("sales")}
                  className={cn(
                    "h-10 gap-2 rounded-xl px-4 text-xs font-medium uppercase tracking-[0.12em]",
                    activeTab === "sales" ? "shadow-[var(--shadow-2xs)]" : "text-muted-foreground",
                  )}
                  data-testid="tab-sales"
                >
                  <TrendingUp className="h-4 w-4" />
                  Sales
                </Button>
                <Button
                  variant={activeTab === "saved" ? "default" : "ghost"}
                  onClick={() => setActiveTab("saved")}
                  className={cn(
                    "h-10 gap-2 rounded-xl px-4 text-xs font-medium uppercase tracking-[0.12em]",
                    activeTab === "saved" ? "shadow-[var(--shadow-2xs)]" : "text-muted-foreground",
                  )}
                  data-testid="tab-saved"
                >
                  <Heart className="h-4 w-4" />
                  Saved Items
                </Button>
                <Button
                  variant={activeTab === "reports" ? "default" : "ghost"}
                  onClick={() => setActiveTab("reports")}
                  className={cn(
                    "h-10 gap-2 rounded-xl px-4 text-xs font-medium uppercase tracking-[0.12em]",
                    activeTab === "reports" ? "shadow-[var(--shadow-2xs)]" : "text-muted-foreground",
                  )}
                  data-testid="tab-reports"
                >
                  <AlertCircle className="h-4 w-4" />
                  Reports
                </Button>
                <Button
                  variant={activeTab === "messages" ? "default" : "ghost"}
                  onClick={() => setActiveTab("messages")}
                  className={cn(
                    "h-10 gap-2 rounded-xl px-4 text-xs font-medium uppercase tracking-[0.12em]",
                    activeTab === "messages" ? "shadow-[var(--shadow-2xs)]" : "text-muted-foreground",
                  )}
                  data-testid="tab-messages"
                >
                  <MessageCircle className="h-4 w-4" />
                  Messages
                </Button>
              </div>

              {/* Listings Tab */}
              {activeTab === "listings" && (
                <div className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Recent Buyer Reviews</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {receivedReviews.length > 0 ? (
                        <div className="space-y-3">
                          {receivedReviews.slice(0, 3).map((review) => (
                            <div key={review.id} className="rounded-lg border p-3">
                              <div className="mb-1 flex items-center justify-between gap-2">
                                <p className="text-sm font-medium">{review.reviewer?.name || "Buyer"}</p>
                                <div className="flex items-center gap-1 text-amber-500">
                                  <Star className="h-4 w-4 fill-current" />
                                  <span className="text-sm font-semibold">{review.rating}/5</span>
                                </div>
                              </div>
                              <p className="text-sm text-muted-foreground">
                                {review.comment?.trim() ? review.comment : "No written comment"}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">No reviews yet. Reviews from buyers will appear here.</p>
                      )}
                    </CardContent>
                  </Card>

                  {listings.map((listing) => (
                    (() => {
                      const salesSummary = salesSummaryByListing[String(listing.id)];
                      const availableQuantity = Number(listing.availableQuantity ?? 0);
                      const totalQuantity = Number(listing.totalQuantity ?? availableQuantity);
                      const soldQuantity = salesSummary?.soldQuantity ?? Math.max(totalQuantity - availableQuantity, 0);
                      const buyersPreview = salesSummary?.buyers?.slice(0, 2) || [];
                      const remainingCount = Math.max((salesSummary?.buyers?.length || 0) - buyersPreview.length, 0);
                      const discount = getListingDiscount(listing);
                      const originalPrice = Number(listing.originalPrice || listing.price || 0);
                      const matchingCampaigns = getMatchingCampaigns(listing);

                      return (
                    <Card key={listing.id} className="hover:shadow-lg transition-shadow" data-testid={`card-listing-${listing.id}`}>
                      <CardContent className="p-6">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-start gap-4">
                            <img 
                              src={listing.image} 
                              alt={listing.title}
                              className="w-20 h-20 rounded-lg object-cover shrink-0"
                            />
                            <div className="flex-1">
                              <div className="flex items-start justify-between gap-2 mb-1">
                                <h3 className="font-semibold" data-testid={`text-item-name-${listing.id}`}>
                                  {listing.title}
                                </h3>
                                <div className="flex flex-wrap justify-end gap-2">
                                  <Badge 
                                    variant={listing.moderationStatus === "pending" ? "outline" : listing.moderationStatus === "rejected" ? "destructive" : listing.status === "sold" ? "default" : listing.status === "active" ? "secondary" : "outline"}
                                    className={listing.status === "sold" ? "bg-green-500" : ""}
                                  >
                                    {listing.moderationStatus === "pending"
                                      ? "Pending Review"
                                      : listing.moderationStatus === "rejected"
                                        ? "Rejected"
                                        : listing.status === "sold"
                                          ? "Sold"
                                          : listing.status === "active"
                                            ? "Active"
                                            : "Paused"}
                                  </Badge>
                                  {discount > 0 && (
                                    <Badge className="bg-green-500 text-white hover:bg-green-600">
                                      Sale · {discount}% off
                                    </Badge>
                                  )}
                                  {matchingCampaigns.map((campaign: any) => (
                                    <Badge key={campaign.id || campaign.slug} variant="outline" className="border-border text-foreground">
                                      {campaign.title}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                              <p className="text-sm text-muted-foreground mb-2">{listing.category}</p>
                              {listing.moderationStatus === "rejected" && listing.moderationNote && (
                                <p className="text-xs text-destructive mb-2">Admin note: {listing.moderationNote}</p>
                              )}
                              <div className="flex flex-wrap items-center gap-3 text-sm">
                                <span className="flex items-center gap-1">
                                  <Eye className="h-4 w-4 text-muted-foreground" />
                                  {listing.views} views
                                </span>
                                <span className="flex items-center gap-1">
                                  <Heart className="h-4 w-4 text-muted-foreground" />
                                  {listing.likes} likes
                                </span>
                                <span className="flex items-center gap-1">
                                  <MessageCircle className="h-4 w-4 text-muted-foreground" />
                                  {listing.messages} messages
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <p className="text-xl font-bold text-primary" data-testid={`text-price-${listing.id}`}>
                                Rs. {listing.price.toLocaleString()}
                              </p>
                              {discount > 0 && (
                                <>
                                  <p className="text-xs text-muted-foreground line-through">
                                    Rs. {originalPrice.toLocaleString()}
                                  </p>
                                  <p className="text-xs text-green-600 mt-1">
                                    {discount}% off
                                  </p>
                                </>
                              )}
                              {matchingCampaigns.length > 0 && (
                                <p className="mt-2 text-xs text-primary font-medium">
                                  In {matchingCampaigns.length} active campaign{matchingCampaigns.length > 1 ? 's' : ''}
                                </p>
                              )}
                            </div>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" data-testid={`button-listing-menu-${listing.id}`}>
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem className="gap-2" onClick={() => navigate(`/item/${listing.id}`)}>
                                  <Eye className="h-4 w-4" />
                                  View Item
                                </DropdownMenuItem>
                                <DropdownMenuItem className="gap-2" onClick={() => handleEditListing(listing)}>
                                  <Edit className="h-4 w-4" />
                                  Edit Listing
                                </DropdownMenuItem>
                                {listing.status !== "sold" && (
                                  <DropdownMenuItem className="gap-2" onClick={() => toggleListingStatus(String(listing.id))}>
                                    <Package className="h-4 w-4" />
                                    {listing.status === "active" ? "Pause" : "Activate"}
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem className="gap-2 text-destructive" onClick={() => handleDeleteListing(String(listing.id))}>
                                  <Trash2 className="h-4 w-4" />
                                  {deletingListingId === String(listing.id) ? "Deleting..." : "Delete"}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>

                        <div className="mt-5 grid gap-3 md:grid-cols-4 text-sm">
                          <div className="rounded-lg border bg-muted/30 p-3">
                            <p className="text-muted-foreground">Views</p>
                            <p className="font-semibold text-lg">{listing.views.toLocaleString()}</p>
                          </div>
                          <div className="rounded-lg border bg-muted/30 p-3">
                            <p className="text-muted-foreground">Sold</p>
                            <p className="font-semibold text-lg">{soldQuantity.toLocaleString()} / {totalQuantity.toLocaleString()}</p>
                          </div>
                          <div className="rounded-lg border bg-muted/30 p-3">
                            <p className="text-muted-foreground">Revenue</p>
                            <p className="font-semibold text-lg">Rs. {salesSummary?.revenue.toLocaleString() || 0}</p>
                          </div>
                          <div className="rounded-lg border bg-muted/30 p-3">
                            <p className="text-muted-foreground">Buyers</p>
                            <p className="font-semibold text-sm">
                              {buyersPreview.length > 0
                                ? buyersPreview.join(", ") + (remainingCount > 0 ? ` +${remainingCount} more` : "")
                                : "No buyers yet"}
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span className="rounded-full bg-muted px-2 py-1">
                            Stock: {availableQuantity.toLocaleString()} left
                          </span>
                          <span className="rounded-full bg-muted px-2 py-1">
                            Orders: {salesSummary?.orders || 0}
                          </span>
                          <span className="rounded-full bg-muted px-2 py-1">
                            Sold quantity: {soldQuantity.toLocaleString()}
                          </span>
                          {discount > 0 && (
                            <span className="rounded-full bg-green-500/10 text-green-700 px-2 py-1">
                              Sale savings: Rs. {(originalPrice - Number(listing.price || 0)).toLocaleString()}
                            </span>
                          )}
                        </div>
                      </CardContent>
                    </Card>
              );
            })()
                  ))}

                  {listings.length === 0 && (
                    <Card>
                      <CardContent className="p-12 text-center">
                        <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                        <h3 className="text-lg font-semibold mb-2">No listings yet</h3>
                        <p className="text-muted-foreground mb-4">Start selling your fashion items today</p>
                        <Link href="/sell">
                          <Button className="bg-primary text-primary-foreground">List Your First Item</Button>
                        </Link>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* Purchases Tab */}
              {activeTab === "purchases" && (
                <div className="space-y-4">
                  {purchases.map((purchase) => (
                    (() => {
                      const alreadyReviewed = givenReviewOrderIds.has(String(purchase.id));
                      return (
                    <Card key={purchase.id} className="hover:shadow-lg transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex items-start gap-4">
                          <img 
                            src={purchase.image} 
                            alt={purchase.title}
                            className="w-20 h-20 rounded-lg object-cover shrink-0"
                          />
                          <div className="flex-1">
                            <h3 className="font-semibold mb-1">{purchase.title}</h3>
                            <p className="text-sm text-muted-foreground mb-2">Seller: {purchase.seller}</p>
                            <div className="flex items-center gap-3">
                              <p className="text-lg font-bold text-primary">Rs. {purchase.totalPrice.toLocaleString()}</p>
                              <Badge variant="outline">Qty: {purchase.quantity}</Badge>
                              <Badge variant={purchase.status === "cancelled" ? "destructive" : "default"}>
                                {purchase.status === "cancelled" ? "Cancelled" : "Delivered"}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mt-2">Purchased on {purchase.purchasedAt}</p>
                          </div>
                          {purchase.status === "delivered" && (
                            alreadyReviewed ? (
                              <Badge variant="secondary" className="gap-1 px-3 py-2">
                                <Star className="h-3.5 w-3.5" />
                                Reviewed
                              </Badge>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                className="gap-1"
                                onClick={() => openReviewDialog(purchase.id, purchase.seller, "seller", purchase.title)}
                                disabled={submittingReviewOrderId === purchase.id}
                              >
                                <Star className="h-4 w-4" />
                                {submittingReviewOrderId === purchase.id ? "Submitting..." : "Leave Review"}
                              </Button>
                            )
                          )}
                        </div>
                      </CardContent>
                    </Card>
                      );
                    })()
                  ))}
                  {purchases.length === 0 && (
                    <Card>
                      <CardContent className="p-12 text-center">
                        <ShoppingBag className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                        <h3 className="text-lg font-semibold mb-2">No purchases yet</h3>
                        <p className="text-muted-foreground">Your purchased items will appear here</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* Sales Tab */}
              {activeTab === "sales" && (
                <div className="space-y-4">
                  {salesOrders.map((order: any) => {
                    const orderId = String(order.id || order._id);
                    const alreadyReviewed = givenReviewOrderIds.has(orderId);
                    const quantity = Number(order.itemSnapshot?.quantity || 1);
                    const totalPrice = Number(order.itemSnapshot?.totalPrice || order.itemSnapshot?.price || 0);

                    return (
                      <Card key={orderId} className="hover:shadow-lg transition-shadow">
                        <CardContent className="p-6">
                          <div className="flex items-start gap-4">
                            <img
                              src={order.itemSnapshot?.coverImage ? `http://localhost:5000${order.itemSnapshot.coverImage}` : ""}
                              alt={order.itemSnapshot?.title || "Item"}
                              className="w-20 h-20 rounded-lg object-cover shrink-0"
                            />
                            <div className="flex-1">
                              <h3 className="font-semibold mb-1">{order.itemSnapshot?.title || "Item"}</h3>
                              <p className="text-sm text-muted-foreground mb-2">Buyer: {order.buyer?.name || "Buyer"}</p>
                              <div className="flex flex-wrap items-center gap-3">
                                <p className="text-lg font-bold text-primary">Rs. {totalPrice.toLocaleString()}</p>
                                <Badge variant="outline">Qty: {quantity}</Badge>
                                <Badge variant={order.status === "cancelled" ? "destructive" : "default"}>
                                  {order.status === "cancelled" ? "Cancelled" : order.status === "delivered" ? "Delivered" : "In Progress"}
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground mt-2">
                                Sold on {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : "-"}
                              </p>
                            </div>
                            {order.status === "delivered" && (
                              alreadyReviewed ? (
                                <Badge variant="secondary" className="gap-1 px-3 py-2">
                                  <Star className="h-3.5 w-3.5" />
                                  Reviewed
                                </Badge>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="gap-1"
                                  onClick={() => openReviewDialog(orderId, order.buyer?.name || "Buyer", "buyer", order.itemSnapshot?.title || "Item")}
                                  disabled={submittingReviewOrderId === orderId}
                                >
                                  <Star className="h-4 w-4" />
                                  {submittingReviewOrderId === orderId ? "Submitting..." : "Review Buyer"}
                                </Button>
                              )
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}

                  {salesOrders.length === 0 && (
                    <Card>
                      <CardContent className="p-12 text-center">
                        <TrendingUp className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                        <h3 className="text-lg font-semibold mb-2">No sales yet</h3>
                        <p className="text-muted-foreground">Sales orders will appear here after buyers place orders.</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* Saved Items Tab */}
              {activeTab === "saved" && (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {savedItems.map((item) => (
                    <Card key={item.id} className="hover:shadow-lg transition-shadow">
                      <CardContent className="p-4">
                        <img 
                          src={item.image} 
                          alt={item.title}
                          className="w-full h-48 rounded-lg object-cover mb-3"
                        />
                        <h3 className="font-semibold mb-1">{item.title}</h3>
                        <p className="text-sm text-muted-foreground mb-2">by {item.seller}</p>
                        <p className="text-xs text-muted-foreground mb-2">{item.likes} likes</p>
                        <p className="text-lg font-bold text-primary mb-3">Rs. {item.price.toLocaleString()}</p>
                        <div className="flex gap-2">
                          <Button size="sm" className="flex-1 bg-primary text-primary-foreground" onClick={() => navigate(`/item/${item.id}`)}>
                            View Item
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => handleToggleSavedItem(String(item.id))}>
                            <Heart className="h-4 w-4 fill-current" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {savedItems.length === 0 && (
                    <Card>
                      <CardContent className="p-12 text-center">
                        <Heart className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                        <h3 className="text-lg font-semibold mb-2">No saved items</h3>
                        <p className="text-muted-foreground">Your saved items will appear here</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* Reports Tab */}
              {activeTab === "reports" && (
                <div className="space-y-4">
                  {reports.map((report) => (
                    <Card key={String(report.id || report._id)} className="hover:shadow-lg transition-shadow">
                      <CardContent className="p-5 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-muted-foreground">{getReportReasonLabel(String(report.reason || "other"))}</p>
                            <h3 className="font-semibold text-base">
                              {report.targetSnapshot?.title || `${String(report.targetType || "target")} #${String(report.targetId || "")}`}
                            </h3>
                            {report.targetSnapshot?.subtitle && (
                              <p className="text-sm text-muted-foreground">{report.targetSnapshot.subtitle}</p>
                            )}
                          </div>
                          <Badge className={getReportStatusClass(String(report.status || "open"))}>
                            {getReportStatusLabel(String(report.status || "open"))}
                          </Badge>
                        </div>

                        {report.details && (
                          <div className="rounded-md border bg-muted/30 p-3 text-sm text-muted-foreground">
                            {report.details}
                          </div>
                        )}

                        {report.adminNote && (
                          <div className="rounded-md border border-border bg-secondary/40 p-3">
                            <p className="text-xs font-medium uppercase tracking-wide text-foreground mb-1">Admin Note</p>
                            <p className="text-sm text-muted-foreground">{report.adminNote}</p>
                          </div>
                        )}

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span>Reported: {report.createdAt ? new Date(report.createdAt).toLocaleString() : "-"}</span>
                          <span>Updated: {report.updatedAt ? new Date(report.updatedAt).toLocaleString() : "-"}</span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}

                  {reports.length === 0 && (
                    <Card>
                      <CardContent className="p-12 text-center">
                        <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                        <h3 className="text-lg font-semibold mb-2">No reports submitted</h3>
                        <p className="text-muted-foreground">If you report a listing, user, or message, it will appear here with live moderation status.</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* Messages Tab */}
              {activeTab === "messages" && (
                <div className="grid lg:grid-cols-3 gap-4">
                  <Card className="lg:col-span-1">
                    <CardHeader>
                      <CardTitle>Conversations</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {conversations.map((conversation) => (
                        <button
                          key={conversation.id}
                          onClick={() => setSelectedConversationId(conversation.id)}
                          className={`w-full text-left rounded-lg border p-3 transition-colors ${
                            selectedConversationId === conversation.id ? "border-primary bg-secondary/40" : "hover:bg-muted/40"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <p className="font-medium line-clamp-1">{conversation.otherParticipant?.name || "User"}</p>
                            {conversation.unreadCount > 0 && (
                              <Badge variant="destructive" className="text-xs">{conversation.unreadCount}</Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-1">{conversation.lastMessageText || "No messages yet"}</p>
                          {conversation.listing?.title && (
                            <p className="text-xs text-muted-foreground mt-1">Item: {conversation.listing.title}</p>
                          )}
                        </button>
                      ))}
                      {conversations.length === 0 && (
                        <p className="text-sm text-muted-foreground">No conversations yet. Start chatting from an item page.</p>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="lg:col-span-2">
                    <CardHeader>
                      <CardTitle>Chat</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {selectedConversationId ? (
                        <>
                          <div className="h-[360px] overflow-y-auto border rounded-md p-3 space-y-3 mb-3">
                            {messages.map((message) => {
                              const isMe = message.sender?.id === user?.id;
                              return (
                                <div key={message.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                                  <div className={`max-w-[80%] rounded-lg px-3 py-2 ${isMe ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                                    <p className="text-sm whitespace-pre-wrap">{message.text}</p>
                                    <p className={`text-[10px] mt-1 ${isMe ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
                                      {new Date(message.createdAt).toLocaleString()}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                            {messages.length === 0 && (
                              <p className="text-sm text-muted-foreground">No messages yet.</p>
                            )}
                          </div>

                          <div className="flex gap-2">
                            <Input
                              value={messageText}
                              onChange={(e) => setMessageText(e.target.value)}
                              placeholder="Type your message..."
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleSendMessage();
                              }}
                            />
                            <Button onClick={handleSendMessage} disabled={sendingMessage || !messageText.trim()}>
                              {sendingMessage ? "Sending..." : "Send"}
                            </Button>
                          </div>
                        </>
                      ) : (
                        <p className="text-sm text-muted-foreground">Select a conversation to read or send messages.</p>
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}

              <Dialog open={editListingDialogOpen} onOpenChange={setEditListingDialogOpen}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Edit Listing</DialogTitle>
                    <DialogDescription>
                      Update your listing details. Approved listings will go back to pending review after edit.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-3">
                    <div className="space-y-1">
                      <Label>Title</Label>
                      <Input
                        value={editListingForm.title}
                        onChange={(e) => setEditListingForm((prev) => ({ ...prev, title: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Description</Label>
                      <Textarea
                        value={editListingForm.description}
                        onChange={(e) => setEditListingForm((prev) => ({ ...prev, description: e.target.value }))}
                        rows={4}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label>Category</Label>
                        <Input
                          value={editListingForm.category}
                          onChange={(e) => setEditListingForm((prev) => ({ ...prev, category: e.target.value }))}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>City</Label>
                        <Input
                          value={editListingForm.city}
                          onChange={(e) => setEditListingForm((prev) => ({ ...prev, city: e.target.value }))}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Price</Label>
                        <Input
                          type="number"
                          min={1}
                          value={editListingForm.price}
                          onChange={(e) => setEditListingForm((prev) => ({ ...prev, price: e.target.value }))}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Available Quantity</Label>
                        <Input
                          type="number"
                          min={0}
                          value={editListingForm.availableQuantity}
                          onChange={(e) => setEditListingForm((prev) => ({ ...prev, availableQuantity: e.target.value }))}
                        />
                      </div>
                    </div>
                  </div>

                  <DialogFooter>
                    <Button variant="outline" onClick={() => setEditListingDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={submitListingEdit} disabled={savingListingEdit}>
                      {savingListingEdit ? "Saving..." : "Save Changes"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Write a Review</DialogTitle>
                    <DialogDescription>
                      Share your experience with {reviewTargetName || "this user"} for {reviewItemTitle || "this order"}.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-4">
                    <div className="rounded-md border bg-muted/30 p-3 text-sm">
                      You are reviewing the {reviewTargetRole}. Honest feedback helps keep VestiNova trusted.
                    </div>
                    <div>
                      <Label className="mb-2 block">Your rating</Label>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((value) => (
                          <button
                            key={value}
                            type="button"
                            onClick={() => setReviewRating(value)}
                            className="p-1"
                            aria-label={`Rate ${value} star${value > 1 ? "s" : ""}`}
                          >
                            <Star
                              className={`h-6 w-6 ${value <= reviewRating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"}`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="review-comment" className="mb-2 block">Comment (optional)</Label>
                      <Textarea
                        id="review-comment"
                        placeholder="What did you like about the product or seller service?"
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        maxLength={1000}
                        rows={4}
                      />
                      <p className="mt-1 text-xs text-muted-foreground">
                        If you write a comment, use at least 10 characters.
                      </p>
                    </div>
                  </div>

                  <DialogFooter>
                    <Button variant="outline" onClick={() => setReviewDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleLeaveReview} disabled={submittingReviewOrderId === reviewOrderId}>
                      {submittingReviewOrderId === reviewOrderId ? "Submitting..." : "Submit Review"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              {/* Edit Profile Tab */}
              {activeTab === "profile" && (
                <div className="max-w-2xl space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-bold">Edit Profile</h2>
                    {!isEditingProfile && (
                      <Button onClick={() => setIsEditingProfile(true)} className="gap-2">
                        <Edit className="h-4 w-4" />
                        Edit
                      </Button>
                    )}
                  </div>

                  <Card>
                    <CardContent className="p-6 space-y-6">
                      {/* Profile Picture */}
                      <div className="flex items-center gap-6">
                        <Avatar className="w-24 h-24">
                          <AvatarImage src={profileData.avatar ? `http://localhost:5000${profileData.avatar}` : ""} />
                          <AvatarFallback className="bg-primary text-white text-2xl">
                            {profileData.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <input
                            type="file"
                            id="avatar-upload"
                            accept="image/*"
                            onChange={handleAvatarChange}
                            className="hidden"
                            disabled={!isEditingProfile}
                          />
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="gap-2"
                            onClick={() => document.getElementById('avatar-upload')?.click()}
                            disabled={!isEditingProfile}
                          >
                            <Camera className="h-4 w-4" />
                            Change Photo
                          </Button>
                          <p className="text-xs text-muted-foreground mt-2">
                            JPG, PNG or GIF. Max size 5MB
                          </p>
                        </div>
                      </div>

                      {/* Profile Fields */}
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="name">Full Name</Label>
                          <Input
                            id="name"
                            value={profileData.name}
                            onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                            disabled={!isEditingProfile}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="email">Email Address</Label>
                          <div className="relative">
                            <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                              id="email"
                              type="email"
                              value={profileData.email}
                              onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                              disabled={!isEditingProfile}
                              className="pl-10"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="phone">Phone Number</Label>
                          <Input
                            id="phone"
                            value={profileData.phone}
                            onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                            disabled={!isEditingProfile}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="location">Location</Label>
                          <Input
                            id="location"
                            value={profileData.location}
                            onChange={(e) => setProfileData({ ...profileData, location: e.target.value })}
                            disabled={!isEditingProfile}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="bio">Bio</Label>
                          <textarea
                            id="bio"
                            value={profileData.bio}
                            onChange={(e) => setProfileData({ ...profileData, bio: e.target.value })}
                            disabled={!isEditingProfile}
                            className="w-full min-h-[100px] px-3 py-2 text-sm rounded-md border border-input bg-background disabled:cursor-not-allowed disabled:opacity-50"
                          />
                        </div>
                      </div>

                      {isEditingProfile && (
                        <div className="flex gap-3">
                          <Button onClick={handleSaveProfile} className="gap-2 bg-primary text-primary-foreground">
                            <Save className="h-4 w-4" />
                            Save Changes
                          </Button>
                          <Button variant="outline" onClick={() => setIsEditingProfile(false)}>
                            Cancel
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Change Password Card */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Lock className="h-5 w-5" />
                        Change Password
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        A password reset link will be sent to your email
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="currentPassword">Current Password</Label>
                        <Input
                          id="currentPassword"
                          type="password"
                          value={passwordData.currentPassword}
                          onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="newPassword">New Password</Label>
                        <Input
                          id="newPassword"
                          type="password"
                          value={passwordData.newPassword}
                          onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="confirmPassword">Confirm New Password</Label>
                        <Input
                          id="confirmPassword"
                          type="password"
                          value={passwordData.confirmPassword}
                          onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                        />
                      </div>

                      <Button onClick={handleChangePassword} className="gap-2">
                        <Lock className="h-4 w-4" />
                        Request Password Change
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Settings Tab */}
              {activeTab === "settings" && (
                <div className="max-w-2xl space-y-6">
                  <h2 className="text-2xl font-bold">Settings</h2>

                  <Card>
                    <CardHeader>
                      <CardTitle>Notification Preferences</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Email Notifications</p>
                          <p className="text-sm text-muted-foreground">Receive email updates about your activity</p>
                        </div>
                        <Switch
                          checked={settingsData.notificationPreferences.email}
                          onCheckedChange={(checked) =>
                            setSettingsData((current) => ({
                              ...current,
                              notificationPreferences: {
                                ...current.notificationPreferences,
                                email: checked,
                              },
                            }))
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Message Notifications</p>
                          <p className="text-sm text-muted-foreground">Get notified when you receive messages</p>
                        </div>
                        <Switch
                          checked={settingsData.notificationPreferences.messages}
                          onCheckedChange={(checked) =>
                            setSettingsData((current) => ({
                              ...current,
                              notificationPreferences: {
                                ...current.notificationPreferences,
                                messages: checked,
                              },
                            }))
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Marketing Emails</p>
                          <p className="text-sm text-muted-foreground">Receive updates about new features and offers</p>
                        </div>
                        <Switch
                          checked={settingsData.notificationPreferences.marketing}
                          onCheckedChange={(checked) =>
                            setSettingsData((current) => ({
                              ...current,
                              notificationPreferences: {
                                ...current.notificationPreferences,
                                marketing: checked,
                              },
                            }))
                          }
                        />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Privacy Settings</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Profile Visibility</p>
                          <p className="text-sm text-muted-foreground">Control who can see your profile</p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setSettingsData((current) => ({
                              ...current,
                              privacySettings: {
                                ...current.privacySettings,
                                profileVisibility:
                                  current.privacySettings.profileVisibility === "public" ? "private" : "public",
                              },
                            }))
                          }
                        >
                          {settingsData.privacySettings.profileVisibility === "public" ? "Public" : "Private"}
                        </Button>
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Show Online Status</p>
                          <p className="text-sm text-muted-foreground">Let others see when you're online</p>
                        </div>
                        <Switch
                          checked={settingsData.privacySettings.showOnlineStatus}
                          onCheckedChange={(checked) =>
                            setSettingsData((current) => ({
                              ...current,
                              privacySettings: {
                                ...current.privacySettings,
                                showOnlineStatus: checked,
                              },
                            }))
                          }
                        />
                      </div>
                    </CardContent>
                  </Card>

                  <div className="flex items-center justify-between rounded-lg border bg-card p-4 shadow-sm">
                    <div>
                      <p className="font-medium">Save Settings</p>
                      <p className="text-sm text-muted-foreground">Persist your notification and privacy choices</p>
                    </div>
                    <Button onClick={handleSaveSettings} disabled={savingSettings} className="gap-2">
                      <Save className="h-4 w-4" />
                      {savingSettings ? "Saving..." : "Save Changes"}
                    </Button>
                  </div>

                  <Card className="border-destructive">
                    <CardHeader>
                      <CardTitle className="text-destructive">Danger Zone</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Delete Account</p>
                          <p className="text-sm text-muted-foreground">Permanently delete your account and all data</p>
                        </div>
                        <Button variant="destructive" size="sm" onClick={() => setDeleteAccountOpen(true)}>
                          Delete
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              <Dialog open={deleteAccountOpen} onOpenChange={setDeleteAccountOpen}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Delete your account?</DialogTitle>
                    <DialogDescription>
                      This permanently removes your account, listings, orders, messages, and related activity.
                      Type DELETE to continue.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-2">
                    <Label htmlFor="delete-confirm">Confirmation</Label>
                    <Input
                      id="delete-confirm"
                      value={deleteAccountConfirmText}
                      onChange={(e) => setDeleteAccountConfirmText(e.target.value)}
                      placeholder="DELETE"
                    />
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setDeleteAccountOpen(false)} disabled={deletingAccount}>
                      Cancel
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={handleDeleteAccount}
                      disabled={deletingAccount || deleteAccountConfirmText !== "DELETE"}
                    >
                      {deletingAccount ? "Deleting..." : "Delete account"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </main>
        </div>
      </SidebarProvider>
      
    </div>
  );
}
