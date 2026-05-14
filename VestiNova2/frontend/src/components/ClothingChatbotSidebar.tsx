import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle, Send, Sparkles, UserRound } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { chatbotAPI } from "@/lib/api";
import { cn } from "@/lib/utils";

type Role = "user" | "bot";

type Message = {
  id: string;
  role: Role;
  content: string;
};

type ClothingKnowledge = {
  intent: string;
  keywords: string[];
  response: string;
};

const CLOTHING_KNOWLEDGE: ClothingKnowledge[] = [
  {
    intent: "size-guide",
    keywords: ["size", "fit", "measure", "length", "chest", "waist"],
    response:
      "For best fit, compare chest, waist, and length with a similar item you already own. If between sizes, choose one size up for relaxed styles and true size for structured formal wear.",
  },
  {
    intent: "fabric-care",
    keywords: ["wash", "care", "fabric", "iron", "dry", "clean"],
    response:
      "Care tips: Hand wash delicate pieces, use cold water for colors, and avoid high heat drying. For embroidered or bridal items, prefer gentle dry cleaning.",
  },
  {
    intent: "bridal-styling",
    keywords: ["bridal", "wedding", "lehenga", "formal", "event"],
    response:
      "For bridal or wedding looks, prioritize fit first, then match accessories by tone. Gold jewelry pairs well with warm palettes, while silver works with cool tones.",
  },
  {
    intent: "casual-outfit",
    keywords: ["casual", "everyday", "daily", "outfit", "style", "look"],
    response:
      "For daily wear, start with one statement piece and keep the rest minimal. Neutral footwear and one accent color usually create a clean, balanced outfit.",
  },
  {
    intent: "shoes-and-bags",
    keywords: ["shoe", "footwear", "bag", "clutch", "accessories"],
    response:
      "Match shoes and bags by texture and occasion. For party wear, metallic accents are versatile. For daytime casual looks, matte neutrals are easiest to style.",
  },
  {
    intent: "offers-and-pricing",
    keywords: ["discount", "sale", "offer", "price", "budget"],
    response:
      "You can usually find the best value in sale-tagged listings and bundles. Compare original price, current price, and condition before buying.",
  },
  {
    intent: "quality-check",
    keywords: ["quality", "condition", "used", "wear", "stain", "damage"],
    response:
      "Before purchase, inspect photos for neckline, cuffs, hems, and closures. These areas reveal actual wear level better than front-only images.",
  },
  {
    intent: "shipping",
    keywords: ["delivery", "shipping", "arrival", "time", "days"],
    response:
      "Delivery time depends on city pair and seller dispatch speed. For urgent orders, message the seller first and confirm timeline before checkout.",
  },
];

const QUICK_QUESTIONS = [
  "How do I choose the right size?",
  "How should I wash delicate clothes?",
  "Suggest a casual outfit idea",
  "How can I check item quality?",
];

const scoreIntent = (text: string, intent: ClothingKnowledge) => {
  return intent.keywords.reduce((score, keyword) => {
    return text.includes(keyword) ? score + 1 : score;
  }, 0);
};

const getLocalClothingReply = (rawInput: string) => {
  const input = rawInput.toLowerCase().trim();

  if (!input) {
    return "Please ask a clothing-related question like size, fabric care, styling, or quality check.";
  }

  if (["hi", "hello", "hey"].some((greet) => input.includes(greet))) {
    return "Hi. I am your clothing assistant. Ask me about size, styling, fabric care, accessories, or quality checks.";
  }

  const bestMatch = CLOTHING_KNOWLEDGE
    .map((intent) => ({ intent, score: scoreIntent(input, intent) }))
    .sort((a, b) => b.score - a.score)[0];

  if (bestMatch && bestMatch.score > 0) {
    return bestMatch.intent.response;
  }

  return "I am trained on clothing topics only. Try asking about size guide, outfit styling, fabric care, shoes and bags, discounts, or item condition.";
};

export function ClothingChatbotSidebar() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [providerLabel, setProviderLabel] = useState("AI powered");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "bot",
      content:
        "Welcome to VestiNova style assistant. I am trained on a small clothing dataset and can help with sizing, styling, and clothing care.",
    },
  ]);

  const messageEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const canSend = useMemo(() => input.trim().length > 0, [input]);

  const sendMessage = async (question?: string) => {
    const content = (question ?? input).trim();
    if (!content) {
      return;
    }

    const userMessage: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      content,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    setLoading(true);

    try {
      const response = await chatbotAPI.ask(content);
      const reply = response.reply?.trim() || getLocalClothingReply(content);

      if (response.source === "groq") {
        setProviderLabel("Groq powered");
      } else if (response.source === "xai") {
        setProviderLabel("Grok powered");
      } else if (response.source === "gemini") {
        setProviderLabel("Gemini powered");
      } else {
        setProviderLabel("Local fallback");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now() + 1}`,
          role: "bot",
          content: reply,
        },
      ]);
    } catch {
      setProviderLabel("Local fallback");
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now() + 1}`,
          role: "bot",
          content: getLocalClothingReply(content),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed z-40 bottom-[max(1.25rem,env(safe-area-inset-bottom,0px))] right-[max(1.25rem,env(safe-area-inset-right,0px))] md:bottom-10 md:right-10">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
            whileHover={{ scale: 1.06, transition: { type: "spring", stiffness: 400, damping: 18 } }}
            whileTap={{ scale: 0.96 }}
          >
            <Button
              size="icon"
              variant="default"
              className="h-14 w-14 rounded-full shadow-[0_12px_40px_-8px_hsla(43,59%,48%,0.55)] hover:shadow-[0_20px_56px_-10px_hsla(43,59%,52%,0.65)]"
              aria-label="Open clothing chat assistant"
            >
              <motion.span className="relative z-10 inline-flex" animate={{ y: [0, -1, 0] }} transition={{ repeat: Infinity, repeatDelay: 6, duration: 1.4, ease: "easeInOut" }}>
                <MessageCircle className="h-5 w-5" strokeWidth={1.65} />
              </motion.span>
              <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-white/25 to-transparent opacity-0 transition duration-500 group-hover:opacity-30" />
            </Button>
          </motion.div>
        </SheetTrigger>

        <SheetContent
          side="right"
          className={cn(
            "flex h-full w-[min(100vw,420px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-none",
            "border-l border-black/[0.06] bg-[#FAF9F6] text-[#121214] shadow-[0_0_0_1px_rgba(0,0,0,0.04),-24px_0_80px_-32px_rgba(0,0,0,0.25)]",
            "dark:border-white/[0.07] dark:bg-[#0C0D0F] dark:text-[#F6F3EE] dark:shadow-[0_0_0_1px_hsla(43,59%,63%,0.06),-28px_0_100px_-40px_rgba(0,0,0,0.65)]",
            "backdrop-blur-2xl",
          )}
        >
          <div className="flex min-h-0 flex-1 flex-col">
            <SheetHeader
              className={cn(
                "relative shrink-0 space-y-3 border-b px-5 pb-5 pt-6 pr-14 text-left",
                "border-black/[0.06] bg-gradient-to-b from-[#F2EFE9] to-[#FAF9F6] dark:border-white/[0.06] dark:from-[#141618] dark:to-[#0C0D0F]",
              )}
            >
              <div className="pointer-events-none absolute inset-x-8 bottom-0 h-px bg-gradient-to-r from-transparent via-[#D6B36A]/35 to-transparent dark:via-[#D6B36A]/25" />
              <div className="flex items-start gap-3">
                <div
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border shadow-md",
                    "border-[#D6B36A]/35 bg-gradient-to-br from-[#E8C98F] via-[#D6B36A] to-[#A67C52] text-[#0D0D0F]",
                    "dark:border-[#D6B36A]/30 dark:shadow-[0_8px_24px_-12px_hsla(43,59%,45%,0.45)]",
                  )}
                >
                  <Sparkles className="h-5 w-5" strokeWidth={1.75} />
                </div>
                <div className="min-w-0 space-y-1">
                  <SheetTitle className="brand-serif text-[1.35rem] font-normal leading-tight tracking-tight text-[#121214] dark:text-[#F6F3EE]">
                    Atelier Assistant
                  </SheetTitle>
                  <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#6B6560] dark:text-[#B8B3AB]">
                    Style concierge
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className={cn(
                    "rounded-full border-[#D6B36A]/35 bg-white/70 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#3A3835]",
                    "dark:border-[#D6B36A]/25 dark:bg-[#1A1D21]/90 dark:text-[#E8DDD0]",
                  )}
                >
                  {providerLabel}
                </Badge>
              </div>
              <SheetDescription className="text-[13px] leading-[1.55] text-[#5C5852] dark:text-[#C9C4BC]">
                Sizing, fabric care, styling, and resale quality — ask in your own words, or tap a suggestion below.
              </SheetDescription>
            </SheetHeader>

            <div
              className={cn(
                "relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5",
                "bg-[#EDE9E2]/90 dark:bg-[#08090A]",
                "[scrollbar-width:thin] [scrollbar-color:hsl(43_59%_63%/0.35)_transparent]",
              )}
            >
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.11] dark:opacity-[0.12]"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.45'/%3E%3C/svg%3E")`,
                }}
              />

              <AnimatePresence initial={false}>
                <div className="relative z-10 flex flex-col gap-5">
                  {messages.map((message) => (
                    <motion.div
                      key={message.id}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, ease: [0.33, 1, 0.68, 1] }}
                      className={cn("flex gap-2.5", message.role === "user" ? "flex-row-reverse" : "flex-row")}
                    >
                      <div
                        className={cn(
                          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border shadow-sm",
                          message.role === "user"
                            ? "border-black/10 bg-white text-[#3A3835] dark:border-white/10 dark:bg-[#23272A] dark:text-[#F6F3EE]"
                            : "border-[#D6B36A]/30 bg-gradient-to-br from-[#1C1E22] to-[#121416] text-[#D6B36A] dark:from-[#1A1D21] dark:to-[#121416]",
                        )}
                      >
                        {message.role === "user" ? (
                          <UserRound className="h-4 w-4" strokeWidth={1.75} />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                        )}
                      </div>
                      <motion.div
                        layout
                        className={cn(
                          "max-w-[85%] rounded-2xl px-4 py-3 text-[13px] leading-relaxed shadow-sm sm:max-w-[min(18rem,calc(100%-2.5rem))]",
                          message.role === "user"
                            ? "rounded-br-md border border-black/[0.08] bg-white text-[#1A1A1C] dark:border-white/[0.1] dark:bg-[#1E2226] dark:text-[#F6F3EE]"
                            : "rounded-bl-md border border-black/[0.06] bg-white/95 text-[#1F1D1B] dark:border-white/[0.08] dark:bg-[#14171A]/95 dark:text-[#EEEBE6]",
                        )}
                      >
                        {message.content}
                      </motion.div>
                    </motion.div>
                  ))}
                  {loading ? (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-2.5"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D6B36A]/30 bg-gradient-to-br from-[#1C1E22] to-[#121416] dark:from-[#1A1D21] dark:to-[#121416]">
                        <Sparkles className="h-3.5 w-3.5 text-[#D6B36A]" />
                      </div>
                      <div className="flex items-center gap-2 rounded-2xl border border-black/[0.06] bg-white/90 px-4 py-2.5 text-[12px] text-[#5C5852] shadow-sm dark:border-white/[0.08] dark:bg-[#14171A]/95 dark:text-[#B8B3AB]">
                        <span className="flex gap-1.5">
                          {[0, 1, 2].map((i) => (
                            <motion.span
                              key={i}
                              className="h-1.5 w-1.5 rounded-full bg-[#D6B36A]"
                              animate={{ opacity: [0.3, 1, 0.3] }}
                              transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.16 }}
                            />
                          ))}
                        </span>
                        Composing a reply…
                      </div>
                    </motion.div>
                  ) : null}
                </div>
              </AnimatePresence>
              <div ref={messageEndRef} className="h-px shrink-0" aria-hidden />
            </div>

            <div
              className={cn(
                "shrink-0 space-y-4 border-t px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4",
                "border-black/[0.06] bg-gradient-to-t from-[#F2EFE9] to-[#FAF9F6] dark:border-white/[0.06] dark:from-[#121416] dark:to-[#0C0D0F]",
              )}
            >
              <div>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8A847C] dark:text-[#8A8680]">
                  Suggestions
                </p>
                <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {QUICK_QUESTIONS.map((question) => (
                    <button
                      key={question}
                      type="button"
                      disabled={loading}
                      onClick={() => sendMessage(question)}
                      className={cn(
                        "shrink-0 snap-start rounded-2xl border px-3.5 py-2.5 text-left text-[12px] font-medium leading-snug shadow-sm transition-[border-color,box-shadow,transform] duration-200",
                        "border-black/[0.08] bg-white/90 text-[#2E2C29] hover:border-[#D6B36A]/45 hover:shadow-md active:scale-[0.98]",
                        "dark:border-white/[0.1] dark:bg-[#16191C]/95 dark:text-[#E8E4DD] dark:hover:border-[#D6B36A]/35",
                        "disabled:pointer-events-none disabled:opacity-50",
                        "max-w-[200px] min-w-[7.5rem]",
                      )}
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>

              <form
                className="flex items-stretch gap-2 rounded-2xl border border-black/[0.08] bg-white/95 p-1.5 shadow-inner dark:border-white/[0.1] dark:bg-[#14171A]/95"
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
              >
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask anything about clothing…"
                  className="min-h-11 flex-1 border-0 bg-transparent px-3 text-[14px] shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 dark:placeholder:text-[#8A8680]"
                  disabled={loading}
                  autoComplete="off"
                />
                <motion.div whileTap={{ scale: 0.94 }} className="self-center">
                  <Button
                    type="submit"
                    size="icon"
                    variant="default"
                    disabled={!canSend || loading}
                    className="h-10 w-10 shrink-0 rounded-xl"
                    aria-label="Send message"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </motion.div>
              </form>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
