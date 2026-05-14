import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import {
  Users,
  Package,
  Bell,
  BarChart3,
  LogOut,
  Menu,
  X,
  Search,
  Trash2,
  Eye,
  Shield,
  Mail,
  Calendar,
  ShoppingBag,
  Flag,
  UserCheck,
  UserX,
  MapPin
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { ThemeToggle } from "@/components/ThemeToggle";
import { adminAPI } from "@/lib/api";

// Removed hardcoded mock data

export default function AdminUsers() {
  const [, navigate] = useLocation();
  const { user, logout, isAdmin } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [viewingUserId, setViewingUserId] = useState<string | null>(null);
  const [viewUserData, setViewUserData] = useState<any | null>(null);
  const [viewUserLoading, setViewUserLoading] = useState(false);

  useEffect(() => {
    if (!user || !isAdmin) {
      navigate("/login");
      return;
    }
    loadUsers();
  }, [user, isAdmin, navigate]);
 
  const loadUsers = async () => {
    try {
      setLoading(true);
      const resp = await adminAPI.getUsers({ page: 1, limit: 50 });
      if (resp.success && resp.users) {
        setUsers(resp.users);
      } else {
        setUsers([]);
      }
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (id: string) => {
    try {
      await adminAPI.deleteUser(id);
      setUsers(users.filter(u => (u._id || u.id) !== id));
    } finally {
      setDeleteUserId(null);
    }
  };

  const handleToggleUserStatus = async (id: string) => {
    const target = users.find(u => (u._id || u.id) === id);
    if (!target) return;
    const nextStatus = target.status === "active" ? "inactive" : "active";
    await adminAPI.updateUserStatus(id, nextStatus);
    setUsers(users.map(u => 
      (u._id || u.id) === id 
        ? { ...u, status: nextStatus }
        : u
    ));
  };

  const handleViewUser = async (id: string) => {
    try {
      setViewingUserId(id);
      setViewUserLoading(true);
      const resp = await adminAPI.getUser(id);
      if (!resp.success || !resp.user) {
        throw new Error(resp.message || "Failed to load user details");
      }
      setViewUserData(resp.user);
    } catch (error: any) {
      alert(error.message || "Failed to load user details");
      setViewingUserId(null);
      setViewUserData(null);
    } finally {
      setViewUserLoading(false);
    }
  };

  const filteredUsers = users.filter(u => {
    const matchesSearch = 
      (u.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.email || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      ((u.username || "").toLowerCase().includes(searchTerm.toLowerCase())) ||
      (u.location || "").toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = filterStatus === "all" || u.status === filterStatus;
    
    return matchesSearch && matchesStatus;
  });

  if (!user || !isAdmin) return null;

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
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
            <Button variant="secondary" className="w-full justify-start gap-2">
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

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        <header className="h-16 border-b bg-card flex items-center justify-between px-6">
          <div>
            <h1 className="text-2xl font-bold">User Management</h1>
            <p className="text-sm text-muted-foreground">Manage all registered users on VestiNova</p>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Badge className="gap-2 bg-primary text-primary-foreground">
              <Shield className="h-3 w-3" />
              Admin
            </Badge>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-auto">
          <div className="space-y-6">
            {/* Filters and Search */}
            <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
              <div className="flex-1 relative w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  placeholder="Search by name, email, username, or location..."
                  className="pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-3">
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="Filter status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Users</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
                <Badge variant="outline">{filteredUsers.length} users</Badge>
              </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground mb-1">Total Users</p>
                  <p className="text-2xl font-bold">{users.length}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground mb-1">Active Users</p>
                  <p className="text-2xl font-bold text-green-500">
                    {users.filter(u => u.status === "active").length}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground mb-1">Verified Users</p>
                  <p className="text-2xl font-bold text-primary">
                    {users.filter(u => u.isEmailVerified).length}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground mb-1">Admin Users</p>
                  <p className="text-2xl font-bold text-primary">
                    {users.filter(u => u.role === "admin").length}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Users List */}
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
              </div>
            ) : (
              <div className="grid gap-4">
                {filteredUsers.map((u) => (
                  <Card key={u._id || u.id} className="hover:shadow-lg transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-4 flex-1">
                          <Avatar className="w-16 h-16">
                            <AvatarImage src={u.profilePhoto ? `http://localhost:5000${u.profilePhoto}` : ""} />
                            <AvatarFallback className="bg-primary text-white text-lg">
                              {u.name?.split(' ').map((n: string) => n[0]).join('') || (u.email || "U").charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          
                          <div className="flex-1 grid gap-4 md:grid-cols-3">
                            {/* User Info */}
                            <div>
                              <p className="font-semibold text-lg mb-1">{u.name || "Unknown"}</p>
                              <p className="text-sm text-muted-foreground mb-2">{u.email}</p>
                              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                                <Mail className="h-3 w-3" />
                                <span className="text-xs">{u.email}</span>
                              </div>
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Calendar className="h-3 w-3" />
                                <span className="text-xs">Joined {new Date(u.createdAt).toLocaleDateString()}</span>
                              </div>
                            </div>

                            {/* Stats */}
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <MapPin className="h-4 w-4 text-blue-500" />
                                <span className="text-sm">{u.location}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Shield className="h-4 w-4 text-green-500" />
                                <span className="text-sm">{u.isEmailVerified ? "Verified" : "Unverified"}</span>
                              </div>
                            </div>

                            {/* Status & Actions */}
                            <div className="flex flex-col gap-3">
                              <Badge 
                                variant={u.status === "active" ? "default" : "secondary"}
                                className={`w-fit ${u.status === "active" ? "bg-green-500" : ""}`}
                              >
                                {u.status}
                              </Badge>
                              
                              <div className="flex flex-wrap gap-2">
                                <Button variant="outline" size="sm" className="gap-1" onClick={() => handleViewUser(String(u._id || u.id))}>
                                  <Eye className="h-3 w-3" />
                                  View
                                </Button>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => handleToggleUserStatus(u._id || u.id)}
                                  className="gap-1"
                                >
                                  {u.status === "active" ? (
                                    <>
                                      <UserX className="h-3 w-3" />
                                      Deactivate
                                    </>
                                  ) : (
                                    <>
                                      <UserCheck className="h-3 w-3" />
                                      Activate
                                    </>
                                  )}
                                </Button>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => setDeleteUserId(u._id || u.id)}
                                  className="gap-1 text-destructive hover:text-destructive"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  Delete
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {filteredUsers.length === 0 && !loading && (
              <Card>
                <CardContent className="p-12 text-center">
                  <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <h3 className="text-lg font-semibold mb-2">No users found</h3>
                  <p className="text-muted-foreground">
                    Try adjusting your search or filter criteria
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </main>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteUserId !== null} onOpenChange={() => setDeleteUserId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete User Account?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the user account,
              all their listings, purchase history, and remove their data from our servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteUserId && handleDeleteUser(deleteUserId)}
            >
              Delete User
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={viewingUserId !== null} onOpenChange={() => { setViewingUserId(null); setViewUserData(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>User Details</DialogTitle>
            <DialogDescription>
              Complete profile and account status for moderation decisions.
            </DialogDescription>
          </DialogHeader>

          {viewUserLoading ? (
            <div className="py-8 text-center text-sm text-muted-foreground">Loading user details...</div>
          ) : viewUserData ? (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-muted-foreground">Name</p>
                  <p className="font-medium">{viewUserData.name || "-"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Email</p>
                  <p className="font-medium">{viewUserData.email || "-"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Status</p>
                  <p className="font-medium capitalize">{viewUserData.status || "-"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Role</p>
                  <p className="font-medium capitalize">{viewUserData.role || "-"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Phone</p>
                  <p className="font-medium">{viewUserData.phone || "-"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Location</p>
                  <p className="font-medium">{viewUserData.location || "-"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Email Verified</p>
                  <p className="font-medium">{viewUserData.isEmailVerified ? "Yes" : "No"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Joined</p>
                  <p className="font-medium">{viewUserData.createdAt ? new Date(viewUserData.createdAt).toLocaleString() : "-"}</p>
                </div>
              </div>
              {viewUserData.bio && (
                <div>
                  <p className="text-muted-foreground">Bio</p>
                  <p>{viewUserData.bio}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="py-8 text-center text-sm text-muted-foreground">No user data available.</div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => { setViewingUserId(null); setViewUserData(null); }}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
