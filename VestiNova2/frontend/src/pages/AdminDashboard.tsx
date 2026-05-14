import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import {
  Users,
  Package,
  Activity,
  BarChart3,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Shield,
  Clock,
  ShoppingBag,
  Flag,
  UserCheck,
  BadgePercent,
  Bell,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { adminAPI } from "@/lib/api";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function AdminDashboard() {
  const [, navigate] = useLocation();
  const { user, logout, isAdmin } = useAuth();
  const [stats, setStats] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    // Redirect if not admin
    if (!user || !isAdmin) {
      navigate("/login");
      return;
    }

    loadData();
  }, [user, isAdmin, navigate]);

  const loadData = async () => {
    setLoading(true);
    try {
      const statsResp = await adminAPI.getStats();
      if (statsResp.success) {
        setStats(statsResp.stats || statsResp.data);
      } else {
        setStats(null);
      }
    } catch (error) {
      console.error("Error loading admin data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (!user || !isAdmin) {
    return null;
  }

  const statCards = stats ? [
    {
      title: "Total Users",
      value: stats.totalUsers,
      change: `+${stats.newUsersThisMonth} this month`,
      icon: Users,
      color: "text-blue-500",
      bgColor: "bg-blue-500/10"
    },
    {
      title: "Active Users",
      value: stats.activeUsers,
      change: `${stats.verifiedUsers} verified`,
      icon: UserCheck,
      color: "text-green-500",
      bgColor: "bg-green-500/10"
    },
    {
      title: "Verified Users",
      value: stats.verifiedUsers,
      change: `${stats.adminUsers} admins`,
      icon: Shield,
      color: "text-primary",
      bgColor: "bg-secondary/60"
    },
    {
      title: "Admin Users",
      value: stats.adminUsers,
      change: `${stats.newUsersThisMonth} new users`,
      icon: Users,
      color: "text-primary",
      bgColor: "bg-secondary/60"
    },
    {
      title: "Campaigns",
      value: stats.totalCampaigns ?? 0,
      change: `${stats.activeCampaigns ?? 0} active`,
      icon: BadgePercent,
      color: "text-orange-500",
      bgColor: "bg-orange-500/10"
    }
  ] : [];

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "evaluation":
        return Package;
      case "alert":
        return Bell;
      case "user":
        return Users;
      default:
        return Activity;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case "evaluation":
        return "text-primary bg-secondary/60";
      case "alert":
        return "text-primary bg-secondary/60";
      case "user":
        return "text-blue-500 bg-blue-500/10";
      default:
        return "text-gray-500 bg-gray-500/10";
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? "w-64" : "w-20"} border-r bg-card transition-all duration-300 flex flex-col`}>
        <div className="h-16 flex items-center justify-between px-4 border-b">
          {sidebarOpen && (
            <Link href="/" className="flex items-center gap-2">
              <img src="/vestinova-logo.png" alt="VestiNova" className="h-6 w-auto" />
              <span className="font-bold">VestiNova</span>
            </Link>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <Button variant="secondary" className="w-full justify-start gap-2">
            <BarChart3 className="h-5 w-5" />
            {sidebarOpen && <span>Dashboard</span>}
          </Button>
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
          <Button
            variant="ghost"
            className="w-full justify-start gap-2 text-destructive"
            onClick={handleLogout}
          >
            <LogOut className="h-5 w-5" />
            {sidebarOpen && <span>Logout</span>}
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="h-16 border-b bg-card flex items-center justify-between px-6">
          <div>
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <p className="text-sm text-muted-foreground">Welcome back, {user.name}</p>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Badge className="gap-2 bg-primary text-primary-foreground">
              <Shield className="h-3 w-3" />
              Admin
            </Badge>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-6 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading dashboard...</p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Stats Grid */}
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                {statCards.map((stat, index) => (
                  <Card key={index} className="hover:shadow-lg transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm font-medium text-muted-foreground mb-1">
                            {stat.title}
                          </p>
                          <h3 className="text-3xl font-bold mb-1">{stat.value}</h3>
                          <p className="text-xs text-muted-foreground">{stat.change}</p>
                        </div>
                        <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                          <stat.icon className={`h-6 w-6 ${stat.color}`} />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Recent Activity */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Recent Activity</CardTitle>
                      <CardDescription>No data available</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>

              {/* Quick Actions */}
              <div className="grid md:grid-cols-3 gap-6">
                <Card className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <Link href="/admin/users">
                      <Button variant="outline" className="w-full justify-between h-auto py-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-blue-500/10">
                            <Users className="h-5 w-5 text-blue-500" />
                          </div>
                          <div className="text-left">
                            <p className="font-medium">Manage Users</p>
                            <p className="text-xs text-muted-foreground">View all users</p>
                          </div>
                        </div>
                        <ChevronRight className="h-5 w-5" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>

                <Card className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <Link href="/admin/listings">
                      <Button variant="outline" className="w-full justify-between h-auto py-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-secondary/60">
                            <Package className="h-5 w-5 text-primary" />
                          </div>
                          <div className="text-left">
                            <p className="font-medium">View Listings</p>
                            <p className="text-xs text-muted-foreground">All product listings</p>
                          </div>
                        </div>
                        <ChevronRight className="h-5 w-5" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>

                <Card className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <Link href="/admin/reports">
                      <Button variant="outline" className="w-full justify-between h-auto py-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-secondary/60">
                            <Flag className="h-5 w-5 text-primary" />
                          </div>
                          <div className="text-left">
                            <p className="font-medium">Manage Reports</p>
                            <p className="text-xs text-muted-foreground">Trust and safety queue</p>
                          </div>
                        </div>
                        <ChevronRight className="h-5 w-5" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              </div>

              {/* Platform Stats */}
              <div className="grid md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Pending Listings</CardTitle>
                    <CardDescription>
                      {stats?.pendingListings ?? 0} listing(s) are waiting for admin review.
                    </CardDescription>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Moderation Focus</CardTitle>
                    <CardDescription>
                      Review listings first, then process open reports in Reports.
                    </CardDescription>
                  </CardHeader>
                </Card>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
