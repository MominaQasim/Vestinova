import { motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={toggleTheme}
      className="rounded-full border-border/60 bg-background/55 backdrop-blur-md hover:border-brand-gold/35"
      data-testid="button-theme-toggle"
    >
      <motion.span key={theme} initial={{ rotate: -24, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 340, damping: 22 }}>
        {theme === "light" ? <Moon className="h-[18px] w-[18px]" strokeWidth={1.6} /> : <Sun className="h-[18px] w-[18px]" strokeWidth={1.6} />}
      </motion.span>
      <span className="sr-only">Toggle theme</span>
    </Button>
  );
}
