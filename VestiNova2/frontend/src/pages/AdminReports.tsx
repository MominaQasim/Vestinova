import { useEffect, useMemo, useState } from "react";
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
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { adminAPI } from "@/lib/api";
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

const statusOptions = ["all", "open", "in-review", "resolved", "dismissed"] as const;
const typeOptions = ["all", "listing", "user", "message"] as const;

export default function AdminReports() {
  const [, navigate] = useLocation();
  const { user, logout, isAdmin } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(false);
  const [reports, setReports] = useState<any[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<(typeof statusOptions)[number]>("all");
  const [targetType, setTargetType] = useState<(typeof typeOptions)[number]>("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!user || !isAdmin) {
      navigate("/login");
      return;
    }
    loadReports();
  }, [user, isAdmin, navigate, status, targetType]);

  const loadReports = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getReports({ status, targetType, page: 1, limit: 100 });
      if (response.success && Array.isArray(response.reports)) {
        setReports(response.reports);
        const mappedNotes: Record<string, string> = {};
        response.reports.forEach((report: any) => {
          const id = String(report._id || report.id);
          mappedNotes[id] = report.adminNote || "";
        });
        setNotes(mappedNotes);
      } else {
        setReports([]);
      }
    } catch (error) {
      console.error("Failed to load reports", error);
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (reportId: string, nextStatus: "open" | "in-review" | "resolved" | "dismissed") => {
    try {
      await adminAPI.updateReportStatus(reportId, nextStatus, notes[reportId] || "");
      setReports((prev) =>
        prev.map((report) =>
          String(report._id || report.id) === reportId
            ? {
                ...report,
                status: nextStatus,
                adminNote: notes[reportId] || "",
                reviewedBy: { name: user?.name || "Admin", email: user?.email || "" },
                reviewedAt: new Date().toISOString(),
              }
            : report
        )
      );
    } catch (error) {
      console.error("Failed to update report", error);
      alert("Failed to update report status.");
    }
  };

  const filteredReports = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return reports;

    return reports.filter((report) => {
      const reporterName = report.reporter?.name || "";
      const reporterEmail = report.reporter?.email || "";
      const reason = report.reason || "";
      const details = report.details || "";
      const targetTitle = report.targetSnapshot?.title || "";
      const targetSubtitle = report.targetSnapshot?.subtitle || "";
      return [reporterName, reporterEmail, reason, details, targetTitle, targetSubtitle].some((value) =>
        String(value).toLowerCase().includes(term)
      );
    });
  }, [reports, search]);

  const counts = useMemo(() => {
    return {
      total: reports.length,
      open: reports.filter((r) => r.status === "open").length,
      inReview: reports.filter((r) => r.status === "in-review").length,
      resolved: reports.filter((r) => r.status === "resolved").length,
    };
  }, [reports]);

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
            <Button variant="ghost" className="w-full justify-start gap-2">
              <BadgePercent className="h-5 w-5" />
              {sidebarOpen && <span>Campaigns</span>}
            </Button>
          </Link>
          <Link href="/admin/reports">
            <Button variant="secondary" className="w-full justify-start gap-2">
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
            <h1 className="text-2xl font-bold">Report Moderation</h1>
            <p className="text-sm text-muted-foreground">Review and resolve platform safety reports</p>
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
            <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Open</p><p className="text-2xl font-bold text-red-500">{counts.open}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">In Review</p><p className="text-2xl font-bold text-amber-500">{counts.inReview}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Resolved</p><p className="text-2xl font-bold text-green-500">{counts.resolved}</p></CardContent></Card>
          </div>

          <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search by reporter, target, reason, or details"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={status} onValueChange={(v) => setStatus(v as any)}>
              <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="in-review">In Review</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="dismissed">Dismissed</SelectItem>
              </SelectContent>
            </Select>
            <Select value={targetType} onValueChange={(v) => setTargetType(v as any)}>
              <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Targets</SelectItem>
                <SelectItem value="listing">Listing</SelectItem>
                <SelectItem value="user">User</SelectItem>
                <SelectItem value="message">Message</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-52"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" /></div>
          ) : (
            <div className="space-y-4">
              {filteredReports.map((report) => {
                const id = String(report._id || report.id);
                const snapshotTitle = report.targetSnapshot?.title || "Unknown target";
                const snapshotSubtitle = report.targetSnapshot?.subtitle || "";
                return (
                  <Card key={id}>
                    <CardHeader>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <CardTitle className="text-base capitalize">{report.reason || "Report"}</CardTitle>
                          <p className="text-sm text-muted-foreground mt-1">
                            Reporter: {report.reporter?.name || "Unknown"} ({report.reporter?.email || "No email"})
                          </p>
                          <p className="text-sm mt-1">
                            <span className="text-muted-foreground">Target:</span> {snapshotTitle}
                            {snapshotSubtitle ? ` (${snapshotSubtitle})` : ""}
                          </p>
                        </div>
                        <Badge variant={report.status === "resolved" ? "default" : report.status === "dismissed" ? "secondary" : "destructive"}>
                          {report.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid md:grid-cols-3 gap-2 text-sm">
                        <p><span className="text-muted-foreground">Target:</span> {report.targetType}</p>
                        <p><span className="text-muted-foreground">Target ID:</span> {String(report.targetId || "-")}</p>
                        <p><span className="text-muted-foreground">Reported:</span> {new Date(report.createdAt).toLocaleString()}</p>
                      </div>
                      {report.details && (
                        <p className="text-sm text-muted-foreground border rounded-md p-3 bg-muted/30">{report.details}</p>
                      )}

                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground">Admin note</p>
                        <Textarea
                          value={notes[id] || ""}
                          onChange={(e) => setNotes((prev) => ({ ...prev, [id]: e.target.value }))}
                          placeholder="Add moderation context or resolution notes"
                          rows={3}
                        />
                      </div>

                      {(report.reviewedBy?.name || report.reviewedAt) && (
                        <p className="text-xs text-muted-foreground">
                          Last action by {report.reviewedBy?.name || "Admin"}
                          {report.reviewedAt ? ` on ${new Date(report.reviewedAt).toLocaleString()}` : ""}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleStatusChange(id, "in-review")}>Mark In Review</Button>
                        <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => handleStatusChange(id, "resolved")}>Resolve</Button>
                        <Button size="sm" variant="secondary" onClick={() => handleStatusChange(id, "dismissed")}>Dismiss</Button>
                        <Button size="sm" variant="destructive" onClick={() => handleStatusChange(id, "open")}>Reopen</Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}

              {filteredReports.length === 0 && (
                <Card>
                  <CardContent className="p-12 text-center">
                    <Flag className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                    <p className="font-semibold">No reports found</p>
                    <p className="text-sm text-muted-foreground">Try changing your filters.</p>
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
