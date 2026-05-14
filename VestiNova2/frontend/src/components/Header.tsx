import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import { LogIn, Menu, ShoppingCart, Sparkles, X, LayoutDashboard, UserRound, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./ThemeToggle";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/auth";
import { getCartCount, getCartUpdatedEventName } from "@/lib/cart";
import { cn } from "@/lib/utils";

interface HeaderProps {
  isLoggedIn?: boolean;
}

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/sell", label: "Sell" },
  { href: "/categories", label: "Marketplace" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

function NavLink({
  href,
  label,
  active,
  onClick,
  className,
}: {
  href: string;
  label: string;
  active: boolean;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <Link href={href} onClick={onClick} className="group">
      <motion.span
        className={cn("flex flex-col", className)}
        whileHover={{ y: -1 }}
        transition={{ duration: 0.28, ease: [0.33, 1, 0.68, 1] }}
      >
        <span
          className={cn(
            "relative inline-flex px-3 py-2 text-[11px] font-medium uppercase tracking-[0.2em] transition-colors duration-300",
            active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          <span className="relative z-10">{label}</span>
          <motion.span
            layout
            className="pointer-events-none absolute left-3 right-3 bottom-1 h-px rounded-full bg-gradient-to-r from-transparent via-brand-gold to-transparent origin-left"
            initial={false}
            animate={{ scaleX: active ? 1 : 0, opacity: active ? 1 : 0 }}
            transition={{ duration: 0.38, ease: [0.33, 1, 0.68, 1] }}
          />
          <span
            className="pointer-events-none absolute inset-0 rounded-lg opacity-0 transition-opacity duration-300 group-hover:opacity-100 bg-[radial-gradient(ellipse_at_50%_120%,hsl(var(--brand-gold)/0.12),transparent_62%)]"
            aria-hidden
          />
        </span>
      </motion.span>
    </Link>
  );
}

export function Header({ isLoggedIn = false }: HeaderProps) {
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const loggedIn = isAuthenticated || isLoggedIn;
  const accountHref = isAuthenticated ? (user?.role === "admin" ? "/admin" : "/dashboard") : "/login";

  const [backdropBlur, setBackdropBlur] = useState(14);

  useEffect(() => {
    const refresh = () => setCartCount(getCartCount());
    const cartEvent = getCartUpdatedEventName();

    refresh();
    window.addEventListener(cartEvent, refresh);
    window.addEventListener("focus", refresh);

    return () => {
      window.removeEventListener(cartEvent, refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || 0;
      setBackdropBlur(Math.min(26, 12 + y * 0.11));
      setScrolled(y > 10);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:px-5 sm:pt-4 md:px-8">
      <motion.header
        layout
        style={{ backdropFilter: `saturate(1.18) blur(${backdropBlur}px)` }}
        className={cn(
          "pointer-events-auto w-full max-w-[1400px] overflow-hidden rounded-[1.35rem] border transition-[box-shadow,background-color,border-color,transform] duration-500 ease-out",
          scrolled
            ? "scale-[0.992] border-[hsl(43_59%_63%/0.14)] bg-background/78 shadow-[0_10px_40px_-16px_rgba(0,0,0,0.07),0_0_0_1px_hsla(43,59%,63%,0.1)] dark:border-white/[0.08] dark:bg-[hsl(210_7%_9%/0.72)] dark:shadow-[0_24px_72px_-32px_rgba(0,0,0,0.72),0_0_0_1px_hsla(43,59%,63%,0.08)]"
            : "scale-100 border-white/12 bg-background/58 shadow-[0_4px_28px_-14px_rgba(0,0,0,0.05)] dark:border-white/[0.06] dark:bg-[hsl(240_7%_6%/0.55)] dark:shadow-none",
        )}
      >
        <div className="hidden md:flex items-center justify-center gap-3 border-b border-border/40 bg-secondary/25 px-6 py-2 text-[10px] font-medium uppercase tracking-[0.28em] text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-brand-gold shrink-0" />
          <span className="truncate">Curated second-hand fashion • Pakistan-wide delivery</span>
        </div>

        <div
          className={cn(
            "luxury-container flex items-center justify-between gap-2 md:gap-4 py-0 transition-all duration-500 ease-out h-14 md:h-[4.25rem]",
            scrolled && "md:h-[3.65rem]",
          )}
        >
          <Link href="/" className="flex min-w-0 shrink-0 items-center gap-2.5 md:gap-3" data-testid="link-home-logo">
            <img src="/vestinova-logo.png" alt="VestiNova" className="h-8 w-auto md:h-10" />
            <div className="hidden min-w-0 sm:flex flex-col leading-tight">
              <span className="brand-serif truncate text-base md:text-lg tracking-[0.08em]">VestiNova</span>
              <span className="text-[8px] uppercase tracking-[0.22em] text-muted-foreground md:text-[9px]">
                Resale atelier
              </span>
            </div>
          </Link>

          <div className="hidden min-w-0 flex-1 justify-center px-2 md:flex">
            <nav className="flex max-w-full items-center justify-center gap-0 overflow-x-auto">
              {navLinks.map((link) => (
                <NavLink key={link.href} href={link.href} label={link.label} active={location === link.href} />
              ))}
            </nav>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-1 sm:gap-2">
            <ThemeToggle />

            <Link href={loggedIn ? "/cart" : "/login"}>
              <Button variant="outline" size="icon" className="relative rounded-full border-border/60 bg-background/50" data-testid="button-cart">
                <motion.span
                  key={loggedIn ? `cart-${cartCount}` : "cart-guest"}
                  initial={{ scale: 0.86 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 420, damping: 22 }}
                >
                  <ShoppingCart className="h-[18px] w-[18px]" />
                </motion.span>
                <AnimatePresence>
                  {loggedIn && cartCount > 0 ? (
                    <motion.span
                      initial={{ opacity: 0, scale: 0.65, y: 4 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.85, y: -3 }}
                      className="absolute -top-2 -right-2 flex min-h-6 min-w-6 items-center justify-center rounded-full border border-[#0D0D0F]/20 bg-gradient-to-br from-[#E4C88A] to-[#D6B36A] px-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#0D0D0F]"
                    >
                      {cartCount > 99 ? "99+" : cartCount}
                    </motion.span>
                  ) : null}
                </AnimatePresence>
              </Button>
            </Link>

            {loggedIn ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="lg"
                    className="gap-2 rounded-full border-border/60 bg-background/60 pl-1.5 pr-3 shadow-[0_2px_20px_-12px_rgba(0,0,0,0.15)] backdrop-blur-md transition-[box-shadow,border-color] duration-300 hover:border-[hsl(43_59%_63%/0.35)] hover:shadow-[0_8px_32px_-16px_hsla(43,59%,50%,0.25)] md:pr-4 h-10 md:h-11"
                    data-testid="button-dashboard"
                  >
                    <Avatar className="h-8 w-8 ring-2 ring-[hsl(43_59%_63%/0.25)] ring-offset-2 ring-offset-background transition-shadow duration-300 hover:ring-[hsl(43_59%_63%/0.45)]">
                      <AvatarImage src={user?.profilePhoto ? `http://localhost:5000${user.profilePhoto}` : ""} />
                      <AvatarFallback className="bg-gradient-to-br from-[#151618] to-[#0D0D0F] text-[11px] font-medium uppercase tracking-[0.1em] text-[#F6F3EE]">
                        {user?.name?.split(" ").map((n) => n[0]).join("") || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden max-w-[7rem] truncate lg:inline text-[11px] font-medium uppercase tracking-[0.12em]">
                      {user?.name?.split(" ")[0] || "Account"}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  sideOffset={10}
                  className="w-56 rounded-2xl border-border/50 bg-popover/95 p-2 shadow-[var(--shadow-lg)] backdrop-blur-xl dark:border-white/[0.08] dark:bg-[hsl(210_7%_10%/0.95)]"
                >
                  <DropdownMenuItem asChild className="cursor-pointer rounded-xl py-2.5 text-[13px]">
                    <Link href={accountHref} className="flex items-center gap-2">
                      <LayoutDashboard className="h-4 w-4 text-brand-gold" />
                      {user?.role === "admin" ? "Admin console" : "Dashboard"}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="cursor-pointer rounded-xl py-2.5 text-[13px]">
                    <Link href="/dashboard/edit-profile" className="flex items-center gap-2">
                      <UserRound className="h-4 w-4 text-brand-gold" />
                      Edit profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-border/60" />
                  <DropdownMenuItem
                    className="cursor-pointer rounded-xl py-2.5 text-[13px] text-destructive focus:text-destructive"
                    onSelect={() => {
                      void logout();
                    }}
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link href="/login">
                <Button variant="default" size="lg" className="hidden sm:inline-flex rounded-full px-6 text-xs uppercase tracking-[0.16em]" data-testid="button-login">
                  <LogIn className="h-4 w-4" />
                  <span>Sign In</span>
                </Button>
              </Link>
            )}

            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild className="md:hidden">
                <Button variant="outline" size="icon" className="rounded-xl border-border/65" aria-label="Open menu">
                  <AnimatePresence mode="wait" initial={false}>
                    {mobileMenuOpen ? (
                      <motion.span key="close" initial={{ rotate: -18, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 18, opacity: 0 }}>
                        <X className="h-5 w-5" />
                      </motion.span>
                    ) : (
                      <motion.span key="menu" initial={{ rotate: 18, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -18, opacity: 0 }}>
                        <Menu className="h-5 w-5" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </Button>
              </SheetTrigger>
              <SheetContent
                side="right"
                className="w-[min(22rem,100vw)] border-l border-border/60 bg-background/92 p-0 backdrop-blur-2xl"
              >
                <motion.div
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.38, ease: [0.33, 1, 0.68, 1] }}
                  className="flex h-full flex-col"
                >
                  <div className="border-b border-border/50 px-6 py-6">
                    <p className="brand-serif text-2xl tracking-[0.12em]">VestiNova</p>
                    <p className="mt-1 text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                      Premium pre-loved fashion
                    </p>
                  </div>
                  <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
                    {navLinks.map((link) => (
                      <Link key={link.href} href={link.href}>
                        <Button
                          variant={location === link.href ? "secondary" : "ghost"}
                          className="h-12 w-full justify-start rounded-xl text-sm font-medium uppercase tracking-[0.16em]"
                          onClick={() => setMobileMenuOpen(false)}
                          data-testid={`link-mobile-nav-${link.label.toLowerCase().replace(/\s/g, "-")}`}
                        >
                          {link.label}
                        </Button>
                      </Link>
                    ))}
                    <Link href={loggedIn ? "/cart" : "/login"}>
                      <Button
                        variant={location === "/cart" ? "secondary" : "ghost"}
                        className="h-12 w-full justify-start rounded-xl text-sm font-medium"
                        onClick={() => setMobileMenuOpen(false)}
                        data-testid="link-mobile-nav-cart"
                      >
                        Cart {loggedIn ? `(${cartCount})` : ""}
                      </Button>
                    </Link>
                  </nav>
                  <div className="border-t border-border/50 p-4">
                    <Link href={loggedIn ? accountHref : "/login"} onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="default" className="h-11 w-full rounded-xl gap-2">
                        <LogIn className="h-4 w-4" />
                        {loggedIn ? "Open account" : "Sign In"}
                      </Button>
                    </Link>
                  </div>
                </motion.div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </motion.header>
    </div>
  );
}
