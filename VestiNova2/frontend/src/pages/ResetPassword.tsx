import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  ShieldCheck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { authAPI } from "@/lib/api";

export default function ResetPassword() {
  const [, navigate] = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [tokenStatus, setTokenStatus] = useState<"valid" | "expired" | "invalid">("valid");
  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: "",
  });

  useEffect(() => {
    // Check token validity
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get("token");
    const email = urlParams.get("email");
    
    if (!token || !email) {
      setTokenStatus("invalid");
    } else {
      setTokenStatus("valid");
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!formData.password || !formData.confirmPassword) {
      alert("Please fill in all fields");
      return;
    }

    if (formData.password.length < 8) {
      alert("Password must be at least 8 characters long");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      alert("Passwords do not match");
      return;
    }

    setLoading(true);
    
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const token = urlParams.get("token") || "";
      const email = urlParams.get("email") || "";
      const resp = await authAPI.resetPassword(token, email, formData.password, formData.confirmPassword);
      if (resp.success) {
        setSuccess(true);
        setTimeout(() => {
          navigate("/login");
        }, 3000);
      } else {
        alert(resp.message || "Failed to reset password");
      }
    } catch (err: any) {
      alert(err.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  if (tokenStatus === "expired" || tokenStatus === "invalid") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-secondary/45 via-background to-accent/25 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-3 mb-2">
              <img src="/vestinova-logo.png" alt="VestiNova" className="h-10 w-auto" />
              <p className="text-2xl font-bold">VestiNova</p>
            </div>
          </div>

          <Card>
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center mx-auto mb-4">
                <XCircle className="h-8 w-8 text-red-600" />
              </div>
              <Badge variant="destructive" className="mb-3">
                {tokenStatus === "expired" ? "Expired" : "Invalid"}
              </Badge>
              <h2 className="text-xl font-bold mb-2">
                {tokenStatus === "expired" ? "Reset Link Expired" : "Invalid Reset Link"}
              </h2>
              <p className="text-muted-foreground mb-6">
                {tokenStatus === "expired"
                  ? "This password reset link has expired. Reset links are valid for 24 hours only."
                  : "This password reset link is invalid or has already been used."}
              </p>
              <div className="space-y-3">
                <Button
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                  onClick={() => navigate("/forgot-password")}
                >
                  Request New Reset Link
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => navigate("/login")}
                >
                  Back to Login
                </Button>
              </div>
            </CardContent>
          </Card>

          <p className="text-center text-xs text-muted-foreground mt-6">
            © 2024 VestiNova - Resell with Style
          </p>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-secondary/45 via-background to-accent/25 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-3 mb-2">
              <img src="/vestinova-logo.png" alt="VestiNova" className="h-10 w-auto" />
              <p className="text-2xl font-bold">VestiNova</p>
            </div>
          </div>

          <Card>
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-950/30 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="h-8 w-8 text-green-600" />
              </div>
              <Badge className="mb-3 bg-green-500">Success</Badge>
              <h2 className="text-xl font-bold mb-2">Password Reset Successful!</h2>
              <p className="text-muted-foreground mb-6">
                Your password has been changed successfully. You can now sign in with your new password.
              </p>
              <Button
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={() => navigate("/login")}
              >
                Continue to Login
              </Button>
              <p className="text-xs text-muted-foreground mt-4">
                Redirecting in 3 seconds...
              </p>
            </CardContent>
          </Card>

          <p className="text-center text-xs text-muted-foreground mt-6">
            © 2024 VestiNova - Resell with Style
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-secondary/45 via-background to-accent/25 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-2">
            <img src="/vestinova-logo.png" alt="VestiNova" className="h-10 w-auto" />
            <p className="text-2xl font-bold">VestiNova</p>
          </div>
        </div>

        <Card>
          <CardContent className="p-8">
            <div className="mb-6">
              <Badge variant="secondary" className="mb-3">Password Reset</Badge>
              <h2 className="text-2xl font-bold mb-2">Create New Password</h2>
              <p className="text-muted-foreground">
                Your new password must be different from previously used passwords.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">New Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter new password"
                    className="h-12 pl-10 pr-10"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Must be at least 8 characters
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm New Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm new password"
                    className="h-12 pl-10 pr-10"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              <Button
                onClick={handleSubmit}
                disabled={loading}
                className="w-full h-12 gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                    Resetting Password...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    Reset Password
                  </>
                )}
              </Button>
            </div>

            <div className="mt-6 pt-6 border-t border-border">
              <div className="flex items-start gap-3 bg-muted/50 rounded-lg p-4">
                <ShieldCheck className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
                <div className="text-sm text-muted-foreground">
                  <p className="font-medium text-foreground mb-1">Password Requirements:</p>
                  <ul className="space-y-1">
                    <li>• At least 8 characters long</li>
                    <li>• Include uppercase and lowercase letters</li>
                    <li>• Include at least one number</li>
                  </ul>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-muted-foreground mt-6">
          Remember your password?{" "}
          <button
            onClick={() => navigate("/login")}
            className="text-primary hover:underline font-medium"
          >
            Sign in
          </button>
        </p>

        <p className="text-center text-xs text-muted-foreground mt-6">
          © 2024 VestiNova - Resell with Style
        </p>
      </div>
    </div>
  );
}
