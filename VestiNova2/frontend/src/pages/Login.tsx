import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Link, useLocation } from "wouter";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Phone,
  AlertCircle,
  ChevronDown,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAuth } from "@/lib/auth";
import { authAPI } from "@/lib/api";
import { cn } from "@/lib/utils";

export default function Login() {
  const [, navigate] = useLocation();
  const { login, register, refreshUser } = useAuth();
  const googleButtonRef = useRef<HTMLDivElement | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendingVerification, setResendingVerification] = useState(false);
  const [showResendVerification, setShowResendVerification] = useState(false);
  const [profileExtrasOpen, setProfileExtrasOpen] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState<File | null>(null);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState<string>("");
  const [formData, setFormData] = useState({
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    name: "",
    location: "",
    bio: "",
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthError = params.get("error");

    if (oauthError) {
      setError(oauthError);
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  useEffect(() => {
    if (!isSignUp) setProfileExtrasOpen(false);
  }, [isSignUp]);

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

    if (!clientId) {
      return;
    }

    let cancelled = false;

    const loadGoogleScript = () =>
      new Promise<void>((resolve, reject) => {
        if ((window as any).google?.accounts?.id) {
          resolve();
          return;
        }

        const existingScript = document.getElementById("google-identity-script");
        if (existingScript) {
          existingScript.addEventListener("load", () => resolve(), { once: true });
          existingScript.addEventListener("error", () => reject(new Error("Failed to load Google sign-in")), { once: true });
          return;
        }

        const script = document.createElement("script");
        script.id = "google-identity-script";
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("Failed to load Google sign-in"));
        document.head.appendChild(script);
      });

    const initializeGoogleButton = async () => {
      try {
        await loadGoogleScript();

        if (cancelled || !googleButtonRef.current || !(window as any).google?.accounts?.id) {
          return;
        }

        googleButtonRef.current.innerHTML = "";

        (window as any).google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response: { credential?: string }) => {
            if (!response.credential) {
              setError("Google sign-in did not return a credential.");
              return;
            }

            try {
              setLoading(true);
              setError("");
              setSuccess("");

              const result = await authAPI.googleLogin(response.credential);

              if (result.success) {
                await refreshUser({ silent: true });
                setSuccess("Login successful!");
                const isAdmin = result.user?.role === "admin";
                navigate(isAdmin ? "/admin" : "/dashboard");
              } else {
                setError(result.message || "Google sign-in failed");
              }
            } catch (err: any) {
              setError(err.message || "Google sign-in failed");
            } finally {
              setLoading(false);
            }
          },
        });

        (window as any).google.accounts.id.renderButton(googleButtonRef.current, {
          theme: "outline",
          size: "large",
          shape: "pill",
          text: "continue_with",
          width: 280,
        });
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || "Failed to initialize Google sign-in.");
        }
      }
    };

    initializeGoogleButton();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  // Client-side validation
  const validateForm = () => {
    if (isSignUp) {
      if (!formData.name.trim()) {
        setError("Name is required");
        return false;
      }
      if (!formData.email.trim()) {
        setError("Email is required");
        return false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        setError("Please enter a valid email address");
        return false;
      }
      if (formData.password.length < 8) {
        setError("Password must be at least 8 characters long");
        return false;
      }
      if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
        setError("Password must contain uppercase, lowercase, and a number");
        return false;
      }
      if (formData.password !== formData.confirmPassword) {
        setError("Passwords do not match");
        return false;
      }
    } else {
      if (!formData.email.trim()) {
        setError("Email is required");
        return false;
      }
      if (!formData.password) {
        setError("Password is required");
        return false;
      }
    }
    return true;
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        setError("Please select an image file");
        return;
      }
      // Validate file size (5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError("Image size must be less than 5MB");
        return;
      }
      setProfilePhoto(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setShowResendVerification(false);

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      if (isSignUp) {
        // Registration
        const formDataToSend = new FormData();
        formDataToSend.append('name', formData.name);
        formDataToSend.append('email', formData.email);
        formDataToSend.append('password', formData.password);
        formDataToSend.append('confirmPassword', formData.confirmPassword);
        if (formData.phone) formDataToSend.append('phone', formData.phone);
        if (formData.location) formDataToSend.append('location', formData.location);
        if (formData.bio) formDataToSend.append('bio', formData.bio);
        if (profilePhoto) formDataToSend.append('profilePhoto', profilePhoto);

        const result = await register(formDataToSend);
        
        if (result.success) {
          setSuccess(result.message || "Registration successful! Please check your email to verify your account.");
          setTimeout(() => {
            const isAdmin = result.user?.role === "admin";
            navigate(isAdmin ? "/admin" : "/dashboard");
          }, 2000);
        } else {
          setError(result.message || "Registration failed");
        }
      } else {
        // Login
        const result = await login(formData.email, formData.password);
        
        if (result.success) {
          setSuccess("Login successful!");
          setTimeout(() => {
            const isAdmin = result.user?.role === "admin";
            navigate(isAdmin ? "/admin" : "/dashboard");
          }, 500);
        } else {
          setError(result.message || "Invalid credentials. Please try again.");
          if ((result.message || "").toLowerCase().includes("verify your email") || (result.message || "").toLowerCase().includes("not verified")) {
            setShowResendVerification(true);
          }
        }
      }
    } catch (err: any) {
      // Handle validation errors from server
      const errors = err.errors || err.data?.errors || [];
      
      if (Array.isArray(errors) && errors.length > 0) {
        // Group errors by field to avoid duplicates and show most relevant message
        const errorsByField = new Map<string, string[]>();
        
        errors.forEach((e: any) => {
          const field = e.path || e.param || e.field || 'general';
          const message = e.msg || e.message || '';
          
          if (message) {
            if (!errorsByField.has(field)) {
              errorsByField.set(field, []);
            }
            errorsByField.get(field)!.push(message);
          }
        });
        
        // Format errors: show one message per field (the first/most important one)
        const formattedErrors = Array.from(errorsByField.entries())
          .map(([field, messages]) => {
            // Capitalize field name
            const fieldName = field === 'general' 
              ? '' 
              : field.charAt(0).toUpperCase() + field.slice(1).replace(/([A-Z])/g, ' $1');
            
            // Use the first (usually most important) error message
            const message = messages[0];
            
            return fieldName ? `${fieldName}: ${message}` : message;
          })
          .filter((msg: string) => msg);
        
        if (formattedErrors.length > 0) {
          setError(formattedErrors.join('\n'));
        } else {
          setError(err.message || "Validation failed. Please check your input.");
        }
      } else if (err.data && err.data.message) {
        // Use message from error data
        setError(err.data.message);
        if (String(err.data.message).toLowerCase().includes("verify your email") || String(err.data.message).toLowerCase().includes("not verified")) {
          setShowResendVerification(true);
        }
      } else {
        setError(err.message || "An error occurred. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!formData.email.trim()) {
      setError("Enter your email first to resend verification.");
      return;
    }

    try {
      setResendingVerification(true);
      setError("");
      const response = await authAPI.resendVerification(formData.email.trim());
      if (response.success) {
        setSuccess(response.message || "Verification email sent. Please check inbox and spam.");
      } else {
        setError(response.message || "Failed to resend verification email.");
      }
    } catch (err: any) {
      setError(err.message || "Failed to resend verification email.");
    } finally {
      setResendingVerification(false);
    }
  };

  return (
    <div className="relative flex h-[100dvh] max-h-[100dvh] flex-col overflow-hidden bg-background text-foreground lg:grid lg:grid-cols-[minmax(0,1.06fr)_minmax(0,1fr)]">
      <div aria-hidden className="pointer-events-none absolute inset-0 z-0">
        <div className="auth-aurora-blob absolute -left-[20%] top-[-32%] h-[58vmin] w-[58vmin] rounded-full bg-[hsl(var(--brand-gold)/0.14)] blur-[100px]" />
        <div className="auth-aurora-blob absolute right-[-12%] bottom-[-24%] h-[48vmin] w-[48vmin] rounded-full bg-[hsl(210_7%_92%/0.42)] blur-[92px] [animation-delay:-5s] dark:bg-[hsl(142_12%_24%/0.32)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,hsl(var(--brand-platinum)/0.32),transparent_58%)] dark:opacity-[0.22]" />
      </div>

      <div className="relative z-[1] hidden min-h-0 flex-col justify-between overflow-hidden border-r border-white/[0.06] bg-[#0D0D0F] text-[#F6F3EE] lg:flex">
        <div className="pointer-events-none absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1539008835657-9e8e9680c956?auto=format&fit=crop&w=2000&q=85"
            alt=""
            className="h-full min-h-full w-full scale-[1.08] object-cover object-[center_28%] opacity-45 mix-blend-luminosity"
          />
          <div className="luxury-grain absolute inset-0 opacity-[0.18]" aria-hidden />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0F] via-[#151618]/88 to-[#111111]/40" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_20%,hsl(43_59%_63%/0.12),transparent_55%)]" />
        </div>
        <div className="relative z-10 flex h-full min-h-0 flex-col justify-between p-10 xl:p-12">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.38em] text-[#D6B36A]/90">Fashion-tech marketplace</p>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65 }}
              className="brand-serif mt-8 max-w-md text-[2.05rem] leading-[1.05] tracking-tight text-[#F5F1EA] xl:text-[2.75rem]"
            >
              Luxury resale, editorial depth.
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15, duration: 0.55 }}
              className="mt-5 max-w-sm text-[13px] leading-relaxed text-[#F7F7F5]/85 xl:text-[15px]"
            >
              Curated bridals, archive handbags, and authenticated pieces — a private network for modern collectors.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.28, duration: 0.5 }}
              className="mt-8 inline-flex items-center gap-2 rounded-full border border-[#E8DDD0]/25 bg-[#151618]/55 px-4 py-2 text-[10px] font-medium uppercase tracking-[0.22em] text-[#D6B36A]/95 backdrop-blur-md"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#4E5B52]" aria-hidden />
              Matte carbon UI · champagne highlights
            </motion.div>
          </div>
          <div className="space-y-2 border-t border-white/10 pt-6 text-[10px] uppercase tracking-[0.26em] text-[#D9D9D6]/80">
            <p>Bridal · Luxury · Shoes · Handbags · Accessories</p>
          </div>
        </div>
      </div>

      <div className="relative z-[1] flex min-h-0 flex-1 flex-col bg-background/65 backdrop-blur-[1px] lg:min-h-0">
        <header className="flex h-[3.25rem] shrink-0 items-center justify-between border-b border-border/40 px-4 backdrop-blur-2xl bg-background/70 sm:h-14 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2.5 sm:gap-3" data-testid="link-home-logo">
            <img src="/vestinova-logo.png" alt="VestiNova" className="h-8 w-auto sm:h-9" />
            <div className="min-w-0 leading-tight">
              <span className="brand-serif block truncate text-base tracking-[0.12em] sm:text-lg">VestiNova</span>
              <span className="text-[8px] uppercase tracking-[0.26em] text-muted-foreground sm:text-[9px]">Private marketplace</span>
            </div>
          </Link>
          <ThemeToggle />
        </header>

        <main className="flex min-h-0 flex-1 items-center justify-center overflow-hidden px-4 py-3 sm:px-6 sm:py-4">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.33, 1, 0.68, 1] }}
            className="mx-auto w-full max-w-[440px]"
          >
            <Card className="glass-card overflow-hidden rounded-[1.5rem] border border-border/50 shadow-[var(--shadow-lg)] dark:border-[hsl(43_59%_63%/0.12)] dark:bg-[hsl(210_7%_10%/0.5)] dark:shadow-[0_0_80px_-30px_hsla(43,59%,40%,0.2)]">
              <CardHeader className="space-y-2 px-6 pb-2 pt-5 text-center sm:px-8 sm:pt-6">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-border/40 bg-secondary/35 shadow-inner dark:bg-card/40">
                  <img src="/vestinova-logo.png" alt="" className="h-7 w-auto opacity-90" />
                </div>
                <CardTitle className="brand-serif text-2xl font-normal tracking-tight sm:text-[1.62rem]">
                  {isSignUp ? "Create your profile" : "Welcome back"}
                </CardTitle>
                <CardDescription className="text-[13px] leading-relaxed text-muted-foreground sm:text-sm">
                  {isSignUp
                    ? "Join the network — list and discover authenticated archive fashion."
                    : "Sign in to continue."}
                </CardDescription>
              </CardHeader>
              <CardContent
                className={cn(
                  "space-y-4 px-6 pb-5 sm:px-8 sm:pb-6",
                  isSignUp
                    ? "max-h-[min(72svh,620px)] overflow-y-auto overscroll-contain lg:max-h-[calc(100dvh-6.75rem)]"
                    : "overflow-visible lg:max-h-none",
                )}
              >
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="whitespace-pre-line text-sm">{error}</AlertDescription>
              </Alert>
            )}

            {showResendVerification && (
              <Button
                type="button"
                variant="outline"
                className="h-10 w-full gap-2 rounded-full border-border/60 text-xs uppercase tracking-[0.12em]"
                onClick={handleResendVerification}
                disabled={resendingVerification}
              >
                {resendingVerification ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                {resendingVerification ? "Sending..." : "Resend Verification Email"}
              </Button>
            )}

            {success && (
              <Alert className="border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/25">
                <AlertCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <AlertDescription className="text-emerald-900 dark:text-emerald-100">{success}</AlertDescription>
              </Alert>
            )}

            <div className="grid grid-cols-1 gap-2.5">
              <div
                ref={googleButtonRef}
                className="flex min-h-11 justify-center rounded-2xl border border-border/45 bg-background/50 py-2 backdrop-blur-md dark:border-white/[0.08] dark:bg-white/[0.04]"
                data-testid="button-google-login"
              />
            </div>

            <div className="space-y-3.5 pt-1">
              {isSignUp && (
                  <div className="space-y-1.5">
                    <Label htmlFor="name" className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Full name *
                    </Label>
                    <Input
                      id="name"
                      type="text"
                      placeholder="Ayesha Khan"
                      className="h-11 rounded-xl border-border/55 bg-background/90 shadow-sm transition-shadow focus-visible:ring-[hsl(var(--brand-gold)/0.28)]"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      data-testid="input-name"
                      required
                    />
                  </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  Email *
                </Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    className="h-11 rounded-xl border-border/55 bg-background/90 pl-10 shadow-sm transition-shadow focus-visible:ring-[hsl(var(--brand-gold)/0.28)]"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    data-testid="input-email"
                    required
                  />
                </div>
              </div>

              {isSignUp && (
                <div className="space-y-1.5">
                  <Label htmlFor="phone" className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    Phone
                  </Label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="+92 300 1234567"
                      className="h-11 rounded-xl border-border/55 bg-background/90 pl-10"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      data-testid="input-phone"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  Password *
                </Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    className="h-11 rounded-xl border-border/55 bg-background/90 pl-10 pr-10"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    data-testid="input-password"
                    required
                  />
                  <button
                    type="button"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-muted-foreground transition hover:bg-muted/60 hover:text-foreground"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {isSignUp && (
                  <p className="text-[11px] leading-snug text-muted-foreground">
                    8+ characters with uppercase, lowercase, and a number.
                  </p>
                )}
              </div>

              {isSignUp && (
                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword" className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    Confirm password *
                  </Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="confirmPassword"
                      type={showPassword ? "text" : "password"}
                      placeholder="Repeat password"
                      className="h-11 rounded-xl border-border/55 bg-background/90 pl-10"
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                      data-testid="input-confirm-password"
                      required
                    />
                  </div>
                </div>
              )}

              {isSignUp && (
                <Collapsible open={profileExtrasOpen} onOpenChange={setProfileExtrasOpen}>
                  <CollapsibleTrigger asChild>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-border/50 bg-muted/20 px-3.5 py-2.5 text-left transition hover:border-[hsl(var(--brand-gold)/0.28)] hover:bg-muted/30"
                    >
                      <span className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Profile extras</span>
                        <span className="rounded-full border border-border/40 bg-background/50 px-2 py-0.5 text-[10px] font-medium normal-case tracking-normal text-muted-foreground">
                          optional
                        </span>
                      </span>
                      <ChevronDown
                        className={cn("h-4 w-4 shrink-0 text-brand-gold transition-transform duration-300", profileExtrasOpen && "rotate-180")}
                      />
                    </button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-3.5 pt-1">
                    <div className="space-y-1.5 pt-1">
                      <Label htmlFor="profilePhoto" className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                        Profile photo
                      </Label>
                      <div className="flex items-center gap-3">
                        {profilePhotoPreview && (
                          <img
                            src={profilePhotoPreview}
                            alt="Preview"
                            className="h-14 w-14 shrink-0 rounded-full border-2 border-border object-cover shadow-sm"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <Input
                            id="profilePhoto"
                            type="file"
                            accept="image/*"
                            onChange={handlePhotoChange}
                            className="h-10 cursor-pointer text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-[11px] file:font-medium"
                          />
                          <p className="mt-1 text-[11px] text-muted-foreground">JPG, PNG or GIF · max 5MB</p>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="location" className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                        Location <span className="font-normal normal-case text-muted-foreground/80">(optional)</span>
                      </Label>
                      <Input
                        id="location"
                        type="text"
                        placeholder="Lahore, Pakistan"
                        className="h-11 rounded-xl border-border/55 bg-background/90 shadow-sm focus-visible:ring-[hsl(var(--brand-gold)/0.28)]"
                        value={formData.location}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="bio" className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                        Bio <span className="font-normal normal-case text-muted-foreground/80">(optional)</span>
                      </Label>
                      <textarea
                        id="bio"
                        placeholder="A single line about your style…"
                        className="min-h-[72px] w-full resize-none rounded-xl border border-border/55 bg-background/90 px-3.5 py-2.5 text-sm leading-relaxed shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--brand-gold)/0.32)] focus-visible:ring-offset-2"
                        value={formData.bio}
                        onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                        maxLength={500}
                      />
                      <p className="text-[11px] text-muted-foreground">{formData.bio.length}/500</p>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              )}

              {!isSignUp && (
                <div className="flex items-center justify-end pt-0.5">
                  <Link href="/forgot-password" className="text-xs font-medium text-primary underline-offset-4 hover:underline">
                    Forgot password?
                  </Link>
                </div>
              )}

              <Button
                type="button"
                variant="default"
                size="lg"
                onClick={handleSubmit}
                disabled={loading}
                className="group relative mt-2 h-11 w-full rounded-full text-xs font-semibold uppercase tracking-[0.18em]"
                data-testid="button-submit"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {isSignUp ? "Creating…" : "Signing in…"}
                  </>
                ) : (
                  <>
                    {isSignUp ? "Create account" : "Sign in"}
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                  </>
                )}
              </Button>
            </div>

            <p className="pt-1 text-center text-[13px] text-muted-foreground">
              {isSignUp ? "Already registered?" : "New to VestiNova?"}{" "}
              <button
                type="button"
                className="font-semibold text-foreground underline decoration-brand-gold/50 underline-offset-4 transition hover:decoration-brand-gold"
                onClick={() => setIsSignUp(!isSignUp)}
                data-testid="button-toggle-auth"
              >
                {isSignUp ? "Sign in" : "Create an account"}
              </button>
            </p>

            {isSignUp && (
              <p className="text-center text-[11px] leading-snug text-muted-foreground">
                By joining you agree to the{" "}
                <Link href="/about" className="text-foreground underline-offset-2 hover:underline">
                  terms & guidelines
                </Link>{" "}
                outlined for sellers and buyers.
              </p>
            )}
              </CardContent>
            </Card>
          </motion.div>
        </main>

        <footer className="shrink-0 border-t border-border/35 px-3 py-2 text-center text-[9px] uppercase tracking-[0.22em] text-muted-foreground sm:py-2.5 lg:py-1.5">
          <p>© 2026 VestiNova</p>
        </footer>
      </div>
    </div>
  );
}
