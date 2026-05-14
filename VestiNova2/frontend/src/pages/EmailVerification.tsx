import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import {
  Mail,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowRight,
  RefreshCw
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function VerifyEmail() {
  const [, navigate] = useLocation();
  const [status, setStatus] = useState<"verifying" | "success" | "expired" | "invalid">("verifying");
  const [email, setEmail] = useState("ayesha@example.com");
  
  // Get token from URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get("token");
    const emailParam = urlParams.get("email");
    
    if (emailParam) {
      setEmail(emailParam);
    }
    
    // Simulate token verification
    setTimeout(() => {
      if (!token) {
        setStatus("invalid");
      } else if (token === "expired") {
        setStatus("expired");
      } else {
        // Check if token is valid (mock check)
        setStatus("success");
      }
    }, 2000);
  }, []);

  const handleResendEmail = () => {
    setStatus("verifying");
    // Simulate resending email
    setTimeout(() => {
      alert("Verification email sent! Please check your inbox.");
      setStatus("verifying");
    }, 1000);
  };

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
            {status === "verifying" && (
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-950/30 flex items-center justify-center mx-auto mb-4">
                  <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
                </div>
                <h2 className="text-xl font-bold mb-2">Verifying Your Email</h2>
                <p className="text-muted-foreground">
                  Please wait while we verify your email address...
                </p>
              </div>
            )}

            {status === "success" && (
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-950/30 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="h-8 w-8 text-green-600" />
                </div>
                <Badge className="mb-4 bg-green-500">Verified</Badge>
                <h2 className="text-xl font-bold mb-2">Email Verified Successfully!</h2>
                <p className="text-muted-foreground mb-6">
                  Your email <strong>{email}</strong> has been verified. You can now access all features of VestiNova.
                </p>
                <div className="space-y-3">
                  <Button
                    className="w-full gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
                    onClick={() => navigate("/dashboard")}
                  >
                    Go to Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => navigate("/")}
                  >
                    Go to Home
                  </Button>
                </div>
              </div>
            )}

            {status === "expired" && (
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-orange-100 dark:bg-orange-950/30 flex items-center justify-center mx-auto mb-4">
                  <XCircle className="h-8 w-8 text-orange-600" />
                </div>
                <Badge variant="secondary" className="mb-4">Expired</Badge>
                <h2 className="text-xl font-bold mb-2">Verification Link Expired</h2>
                <p className="text-muted-foreground mb-6">
                  This verification link has expired. Verification links are valid for 24 hours only.
                </p>
                <div className="space-y-3">
                  <Button
                    className="w-full gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
                    onClick={handleResendEmail}
                  >
                    <RefreshCw className="h-4 w-4" />
                    Resend Verification Email
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => navigate("/login")}
                  >
                    Back to Login
                  </Button>
                </div>
              </div>
            )}

            {status === "invalid" && (
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center mx-auto mb-4">
                  <XCircle className="h-8 w-8 text-red-600" />
                </div>
                <Badge variant="destructive" className="mb-4">Invalid</Badge>
                <h2 className="text-xl font-bold mb-2">Invalid Verification Link</h2>
                <p className="text-muted-foreground mb-6">
                  This verification link is invalid or has already been used. Please check your email for the correct link or request a new one.
                </p>
                <div className="space-y-3">
                  <Button
                    className="w-full gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
                    onClick={handleResendEmail}
                  >
                    <RefreshCw className="h-4 w-4" />
                    Resend Verification Email
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => navigate("/login")}
                  >
                    Back to Login
                  </Button>
                </div>
              </div>
            )}

            <div className="mt-6 pt-6 border-t border-border text-center">
              <p className="text-sm text-muted-foreground">
                Need help?{" "}
                <button
                  onClick={() => navigate("/contact")}
                  className="text-primary hover:underline"
                >
                  Contact Support
                </button>
              </p>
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