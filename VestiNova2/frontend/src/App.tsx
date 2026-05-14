import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme";
import { AuthProvider } from "@/lib/auth";

import Landing from "@/pages/Landing";
import EditProfile from "@/pages/EditProfile";
import Dashboard from "@/pages/Dashboard";
import Login from "@/pages/Login";
import About from "@/pages/About";
import Contact from "@/pages/Contact";
import Categories from "@/pages/Categories";
import AdminDashboard from "@/pages/AdminDashboard";
import AdminUsers from "@/pages/AdminUsers";
import AdminListings from "@/pages/AdminListings";
import AdminReports from "@/pages/AdminReports";
import AdminCampaigns from "@/pages/AdminCampaigns";
import SellItem from "@/pages/SellItem";
import ItemDetail from "@/pages/ItemDetails";
import CartPage from "@/pages/Cart";
import CheckoutPage from "@/pages/Checkout";
import VerifyEmail from "@/pages/EmailVerification";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ClothingChatbotSidebar } from "@/components/ClothingChatbotSidebar";

/** No global page-out/page-in animation — `AnimatePresence mode="wait"` was delaying every navigation. */
function AppRoutes() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/sell" component={SellItem} />
      <Route path="/sellitem" component={SellItem} />
      <Route path="/login" component={Login} />
      <Route path="/about" component={About} />
      <Route path="/contact" component={Contact} />
      <Route path="/shop" component={Categories} />
      <Route path="/categories" component={Categories} />

      <Route path="/item/:id" component={ItemDetail} />
      <Route path="/cart">
        <ProtectedRoute>
          <CartPage />
        </ProtectedRoute>
      </Route>
      <Route path="/checkout">
        <ProtectedRoute>
          <CheckoutPage />
        </ProtectedRoute>
      </Route>
      <Route path="/verify-email" component={VerifyEmail} />
      <Route path="/forgot-password" component={ForgotPassword} />
      <Route path="/reset-password" component={ResetPassword} />

      <Route path="/dashboard">
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      </Route>
      <Route path="/dashboard/edit-profile">
        <ProtectedRoute>
          <EditProfile />
        </ProtectedRoute>
      </Route>

      <Route path="/admin">
        <ProtectedRoute requireAdmin>
          <AdminDashboard />
        </ProtectedRoute>
      </Route>
      <Route path="/admin/users">
        <ProtectedRoute requireAdmin>
          <AdminUsers />
        </ProtectedRoute>
      </Route>
      <Route path="/admin/listings">
        <ProtectedRoute requireAdmin>
          <AdminListings />
        </ProtectedRoute>
      </Route>
      <Route path="/admin/campaigns">
        <ProtectedRoute requireAdmin>
          <AdminCampaigns />
        </ProtectedRoute>
      </Route>
      <Route path="/admin/reviews">
        <ProtectedRoute requireAdmin>
          <AdminReports />
        </ProtectedRoute>
      </Route>
      <Route path="/admin/reports">
        <ProtectedRoute requireAdmin>
          <AdminReports />
        </ProtectedRoute>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ThemeProvider>
          <TooltipProvider>
            <Toaster />
            <AppRoutes />
            <ClothingChatbotSidebar />
          </TooltipProvider>
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
