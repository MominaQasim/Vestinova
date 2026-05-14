import { motion } from "framer-motion";

export function AppSplash() {
  return (
    <motion.div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.55, ease: [0.33, 1, 0.68, 1] }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-90 bg-[radial-gradient(ellipse_90%_55%_at_18%_-12%,hsl(var(--brand-gold)/0.12),transparent_50%),radial-gradient(ellipse_70%_45%_at_88%_108%,hsl(var(--brand-rose)/0.1),transparent_52%)]"
      />

      <motion.div
        initial={{ opacity: 0, y: 10, filter: "blur(6px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.75, ease: [0.25, 0.46, 0.45, 1] }}
        className="relative flex flex-col items-center gap-8"
      >
        <div className="relative">
          <motion.div
            className="absolute -inset-8 rounded-full bg-[hsl(var(--brand-gold)/0.08)] blur-2xl"
            animate={{ scale: [1, 1.06, 1], opacity: [0.5, 0.85, 0.5] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          />
          <img src="/vestinova-logo.png" alt="" className="relative h-14 w-auto md:h-[4.25rem]" />
        </div>

        <div className="text-center">
          <p className="brand-serif text-2xl tracking-[0.22em] text-foreground md:text-3xl">VestiNova</p>
          <p className="mt-3 text-[10px] font-medium uppercase tracking-[0.4em] text-muted-foreground">
            Curated resale
          </p>
        </div>

        <div className="flex h-1 w-36 overflow-hidden rounded-full bg-muted">
          <motion.div
            className="h-full w-1/3 rounded-full bg-[hsl(var(--brand-gold))]"
            initial={{ x: "-120%" }}
            animate={{ x: "320%" }}
            transition={{ duration: 1.15, repeat: Infinity, ease: [0.45, 0, 0.55, 1], repeatDelay: 0.2 }}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
