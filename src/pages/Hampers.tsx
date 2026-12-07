import { useState, useMemo, useEffect, useCallback } from "react";
import {
  Gift,
  ShoppingCart,
  Plus,
  Minus,
  ArrowLeft,
  Package,
  Sparkles,
  Search,
  Trash2,
  CheckCircle2,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  AlertCircle,
  Check,
  ShoppingBag,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useCart } from "@/hooks/use-cart";
import { useInventory } from "@/lib/inventory";
import { CATALOG } from "@/lib/catalog";
import { useProducts } from "@/lib/products";
import { useHamperDraft } from "@/lib/hamperDraft";
import { CartCounter } from "@/components/CartCounter";
import { toast } from "sonner";
import hamperClassicFallback from "@/assets/hamper-classic.webp";
import { cn } from "@/lib/utils";
import {
  GIFTING_EDIT_HAMPERS,
  HAMPER_FLAVOUR_OPTIONS,
  GiftingHamper,
  HamperOptionItem,
  HamperSectionKind,
  HamperSelections,
  buildDefaultSelections,
  getSectionSelectedCount,
} from "@/lib/hampers";

const CATEGORY_LABELS: Record<string, string> = {
  all: "All Products",
  puffs: "Roasted Puffs",
  cookies: "Cookies",
  sticks: "Crunchy Sticks",
  sweets: "Sweets & Baklava",
  accessories: "Accessories",
};

function WindowJuteBagArtwork({ className = "w-14 h-14" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Window Jute Bag"
    >
      {/* Bag handles */}
      <path
        d="M27 25C27 16 32 11 40 11C48 11 53 16 53 25"
        stroke="#8B6843"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* Main woven jute body */}
      <rect
        x="14"
        y="24"
        width="52"
        height="46"
        rx="6"
        fill="#D6B486"
        stroke="#9A7548"
        strokeWidth="2.5"
      />
      {/* Top stitched rim */}
      <line x1="16" y1="30" x2="64" y2="30" stroke="#9A7548" strokeWidth="1.2" strokeDasharray="3 3" />
      {/* Clear Gift Window */}
      <rect
        x="22"
        y="34"
        width="36"
        height="26"
        rx="4"
        fill="#FFF9F0"
        fillOpacity="0.88"
        stroke="#B58D5D"
        strokeWidth="1.5"
      />
      {/* Window shine */}
      <path d="M26 54L36 37M33 56L44 37" stroke="#E8D8C3" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function HampersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToCart } = useCart();
  const { isSoldOut, getMRP, getMainImage, getStock } = useInventory();
  const { products } = useProducts();
  const { draft, totalItems: draftItemCount, setItemQty, addItem, clear } = useHamperDraft();

  // Tab mode: "collection" (The Gifting Edit 12 hampers) vs "open" (Open Custom Mix)
  const initialTab = searchParams.get("tab") === "custom" ? "open" : "collection";
  const [builderMode, setBuilderMode] = useState<"collection" | "open">(initialTab);

  // Sync URL ?hamper= parameter to active curated hamper
  const paramHamperSlug = searchParams.get("hamper");
  const initialHamper = useMemo(() => {
    if (paramHamperSlug) {
      const found = GIFTING_EDIT_HAMPERS.find((h) => h.slug === paramHamperSlug);
      if (found) return found;
    }
    // Default to 02 Dil Chahta Crunch or 01 Chhoti Si Khushi
    return GIFTING_EDIT_HAMPERS[0];
  }, [paramHamperSlug]);

  const [selectedHamperSlug, setSelectedHamperSlug] = useState<string>(initialHamper.slug);

  useEffect(() => {
    if (paramHamperSlug) {
      const found = GIFTING_EDIT_HAMPERS.find((h) => h.slug === paramHamperSlug);
      if (found) {
        setSelectedHamperSlug(found.slug);
        setBuilderMode("collection");
      }
    }
  }, [paramHamperSlug]);

  const selectedHamper: GiftingHamper = useMemo(() => {
    return (
      GIFTING_EDIT_HAMPERS.find((h) => h.slug === selectedHamperSlug) || GIFTING_EDIT_HAMPERS[0]
    );
  }, [selectedHamperSlug]);

  // Separate individual products (used both to dynamically enrich options and for Open Custom Mix)
  const allCatalogProducts = useMemo(() => {
    if (products.length > 0) {
      return products
        .filter((p) => p.is_active !== false)
        .map((p) => ({
          slug: p.slug,
          name: p.name,
          tagline: p.tagline,
          image: p.image || (p.images && p.images[0]) || "",
          price: p.price,
          category: p.category as any,
          moq: p.moq,
          isHamper: Boolean(p.is_hamper || p.category === "hampers"),
          isSoldOut: p.is_sold_out || p.available_stock <= 0,
          stock: p.available_stock,
          netWeight: p.net_weight,
        }));
    }
    return Object.values(CATALOG)
      .filter((p) => !p.isSoldOut || !p.isHamper)
      .map((p) => ({ ...p, netWeight: undefined as string | undefined }));
  }, [products]);

  const individualProducts = useMemo(
    () => allCatalogProducts.filter((p) => !p.isHamper),
    [allCatalogProducts]
  );

  // Build flavour options map with live images from Inventory + any new custom items added in Admin
  const dynamicFlavourOptions = useMemo(() => {
    const resolveImage = (slug: string, fallback: string) =>
      (getMainImage ? getMainImage(slug) : "") || fallback;

    const map: Record<HamperSectionKind, HamperOptionItem[]> = {
      puffs: HAMPER_FLAVOUR_OPTIONS.puffs.map((o) => ({
        ...o,
        image: resolveImage(o.slug, o.image),
      })),
      cookies: HAMPER_FLAVOUR_OPTIONS.cookies.map((o) => ({
        ...o,
        image: resolveImage(o.slug, o.image),
      })),
      sticks: HAMPER_FLAVOUR_OPTIONS.sticks.map((o) => ({
        ...o,
        image: resolveImage(o.slug, o.image),
      })),
      millet_cookies: HAMPER_FLAVOUR_OPTIONS.millet_cookies.map((o) => ({
        ...o,
        image: resolveImage(o.slug, o.image),
      })),
      sweets: HAMPER_FLAVOUR_OPTIONS.sweets.map((o) => ({
        ...o,
        image: resolveImage(o.slug, o.image),
      })),
      jute_bag: HAMPER_FLAVOUR_OPTIONS.jute_bag,
    };

    const existingSlugs = new Set(
      Object.values(map).flatMap((arr) => arr.map((o) => o.slug))
    );

    // Include any new custom individual product created via Admin in its corresponding section
    for (const p of individualProducts) {
      if (existingSlugs.has(p.slug) || p.slug === "fomo-steel-bottle") continue;
      let targetKind: HamperSectionKind | null = null;
      if (p.category === "puffs") targetKind = "puffs";
      else if (p.category === "sticks") targetKind = "sticks";
      else if (p.category === "sweets") targetKind = "sweets";
      else if (p.category === "cookies") {
        const lower = p.name.toLowerCase();
        targetKind =
          lower.includes("jaggery") ||
          lower.includes("millet") ||
          lower.includes("bajra") ||
          lower.includes("nachni") ||
          lower.includes("jowaar")
            ? "millet_cookies"
            : "cookies";
      }
      if (targetKind) {
        map[targetKind].push({
          slug: p.slug,
          name: p.name,
          shortName: p.name,
          flavourNote: `${p.tagline || "Fresh Batch"} • ₹${p.price}`,
          hamperMrp: p.price || 340,
          image: resolveImage(p.slug, p.image || hamperClassicFallback),
        });
      }
    }

    return map;
  }, [individualProducts, getMainImage]);

  // Selection state per hamper slug so switching hampers preserves progress
  const [selectionsByHamper, setSelectionsByHamper] = useState<
    Record<string, HamperSelections>
  >(() => {
    const initial: Record<string, HamperSelections> = {};
    for (const h of GIFTING_EDIT_HAMPERS) {
      initial[h.slug] = buildDefaultSelections(h);
    }
    return initial;
  });

  // Track which Subway dropdown sections are currently expanded
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [curatedGiftNote, setCuratedGiftNote] = useState("");
  const [curatedBoxQty, setCuratedBoxQty] = useState(1);
  const [addingCurated, setAddingCurated] = useState(false);

  // Whenever selected hamper changes, open all its Subway sections cleanly
  useEffect(() => {
    const nextOpen: Record<string, boolean> = {};
    selectedHamper.sections.forEach((sec) => {
      nextOpen[sec.id] = true;
    });
    setExpandedSections(nextOpen);
    setCuratedBoxQty(1);
  }, [selectedHamper]);

  const currentSelections: HamperSelections = useMemo(() => {
    return selectionsByHamper[selectedHamper.slug] || buildDefaultSelections(selectedHamper);
  }, [selectionsByHamper, selectedHamper]);

  const handleSelectHamper = useCallback(
    (hamper: GiftingHamper, scrollToBuilder = true) => {
      setBuilderMode("collection");
      setSelectedHamperSlug(hamper.slug);
      setSearchParams({ hamper: hamper.slug }, { replace: true });
      if (scrollToBuilder) {
        setTimeout(() => {
          document
            .getElementById("subway-hamper-builder")
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 40);
      }
    },
    [setSearchParams]
  );

  // Single-choice swap (requiredQty === 1)
  const handlePickSingleOption = useCallback(
    (sectionId: string, optionSlug: string) => {
      setSelectionsByHamper((prev) => ({
        ...prev,
        [selectedHamper.slug]: {
          ...(prev[selectedHamper.slug] || buildDefaultSelections(selectedHamper)),
          [sectionId]: { [optionSlug]: 1 },
        },
      }));
    },
    [selectedHamper]
  );

  // Multi-choice stepper (requiredQty === 2, etc.)
  const handleAdjustMultiOption = useCallback(
    (sectionId: string, optionSlug: string, delta: number, maxTotal: number) => {
      setSelectionsByHamper((prev) => {
        const curHamperMap =
          prev[selectedHamper.slug] || buildDefaultSelections(selectedHamper);
        const curSecMap = { ...(curHamperMap[sectionId] || {}) };
        const currentQty = curSecMap[optionSlug] || 0;
        const totalSelected = Object.values(curSecMap).reduce((s, n) => s + n, 0);

        if (delta > 0) {
          if (totalSelected >= maxTotal) {
            toast.info(`Maximum ${maxTotal} items allowed in this section — remove one to swap.`);
            return prev;
          }
          curSecMap[optionSlug] = currentQty + delta;
        } else {
          const next = Math.max(0, currentQty + delta);
          if (next === 0) {
            delete curSecMap[optionSlug];
          } else {
            curSecMap[optionSlug] = next;
          }
        }

        return {
          ...prev,
          [selectedHamper.slug]: {
            ...curHamperMap,
            [sectionId]: curSecMap,
          },
        };
      });
    },
    [selectedHamper]
  );

  const handleClearSection = useCallback(
    (sectionId: string) => {
      setSelectionsByHamper((prev) => ({
        ...prev,
        [selectedHamper.slug]: {
          ...(prev[selectedHamper.slug] || buildDefaultSelections(selectedHamper)),
          [sectionId]: {},
        },
      }));
    },
    [selectedHamper]
  );

  const handleResetHamperDefaults = useCallback(() => {
    setSelectionsByHamper((prev) => ({
      ...prev,
      [selectedHamper.slug]: buildDefaultSelections(selectedHamper),
    }));
    toast.success(`Reset "${selectedHamper.name}" to default flavours.`);
  }, [selectedHamper]);

  const toggleSectionExpanded = (sectionId: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: !(prev[sectionId] ?? true),
    }));
  };

  // Resolve chosen items summary + live MRP for currently selected hamper
  const curatedSummary = useMemo(() => {
    const itemsList: {
      sectionId: string;
      sectionTitle: string;
      option: HamperOptionItem;
      qty: number;
    }[] = [];
    const incompleteSections: string[] = [];
    let computedMrp = 0;

    for (const sec of selectedHamper.sections) {
      const options = dynamicFlavourOptions[sec.kind] || [];
      const chosenMap =
        sec.mode === "all_fixed" || sec.mode === "included"
          ? sec.defaultSelections
          : currentSelections[sec.id] || {};
      const count = Object.values(chosenMap).reduce((s, n) => s + (n > 0 ? n : 0), 0);

      if (sec.mode === "pick" && count !== sec.requiredQty) {
        incompleteSections.push(sec.id);
      }

      for (const [slug, qty] of Object.entries(chosenMap)) {
        if (!qty || qty <= 0) continue;
        const opt = options.find((o) => o.slug === slug);
        if (!opt) continue;
        computedMrp += opt.hamperMrp * qty;
        itemsList.push({
          sectionId: sec.id,
          sectionTitle: sec.title,
          option: opt,
          qty,
        });
      }
    }

    const offerPrice = getMRP ? getMRP(selectedHamper.slug) || selectedHamper.offerPrice : selectedHamper.offerPrice;
    const totalSaved = Math.max(0, computedMrp - offerPrice);
    const savePct = computedMrp > 0 ? ((totalSaved / computedMrp) * 100).toFixed(1) : "0.0";

    return {
      itemsList,
      incompleteSections,
      isComplete: incompleteSections.length === 0,
      computedMrp,
      offerPrice,
      totalSaved,
      savePct,
    };
  }, [selectedHamper, currentSelections, dynamicFlavourOptions, getMRP]);

  const handleAddCuratedHamperToCart = async () => {
    if (!curatedSummary.isComplete) {
      const firstIncompleteId = curatedSummary.incompleteSections[0];
      const sec = selectedHamper.sections.find((s) => s.id === firstIncompleteId);
      setExpandedSections((prev) => ({ ...prev, [firstIncompleteId]: true }));
      document
        .getElementById(`hamper-section-${firstIncompleteId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      toast.error(
        sec
          ? `Please select all ${sec.requiredQty} item(s) under "${sec.title}".`
          : "Please complete your flavour selections before adding to cart."
      );
      return;
    }

    setAddingCurated(true);
    try {
      const packItems = curatedSummary.itemsList.map(
        (entry) => `${entry.option.name} × ${entry.qty}`
      );
      if (curatedGiftNote.trim()) {
        packItems.push(`Gift Note: "${curatedGiftNote.trim()}"`);
      }

      await addToCart(selectedHamper.slug, {
        qty: curatedBoxQty,
        variant: "single",
        nameOverride: `#${selectedHamper.number} ${selectedHamper.name}`,
        priceOverride: curatedSummary.offerPrice,
        imageOverride:
          (getMainImage ? getMainImage(selectedHamper.slug) : "") || selectedHamper.image,
        packItems,
        moqOverride: 1,
      });
      setCuratedGiftNote("");
      setCuratedBoxQty(1);
    } finally {
      setAddingCurated(false);
    }
  };

  // ============================================================================
  // OPEN BUILD-YOUR-OWN CUSTOM HAMPER LOGIC (for /products "+ Add to Hamper")
  // ============================================================================
  const availableCategories = useMemo(() => {
    const cats = new Set<string>(["all"]);
    individualProducts.forEach((p) => {
      if (p.category) cats.add(p.category);
    });
    return Array.from(cats);
  }, [individualProducts]);

  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [customHamperTitle, setCustomHamperTitle] = useState("");
  const [customHamperBoxQty, setCustomHamperBoxQty] = useState(1);
  const [addingCustom, setAddingCustom] = useState(false);

  const filteredIndividuals = useMemo(() => {
    return individualProducts.filter((p) => {
      if (selectedCategory !== "all" && p.category !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          (p.tagline || "").toLowerCase().includes(q) ||
          (p.category || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [individualProducts, selectedCategory, searchQuery]);

  const selectedEntries = useMemo(() => {
    return Object.entries(draft)
      .filter(([, qty]) => qty > 0)
      .map(([slug, qty]) => {
        const prod = individualProducts.find((p) => p.slug === slug) || CATALOG[slug];
        if (!prod) return null;
        const unitPrice = getMRP ? getMRP(slug) : prod.price;
        const img = (getMainImage ? getMainImage(slug) : null) || prod.image;
        return {
          slug,
          name: prod.name,
          tagline: prod.tagline,
          image: img,
          unitPrice,
          qty,
          lineTotal: unitPrice * qty,
        };
      })
      .filter(Boolean) as {
      slug: string;
      name: string;
      tagline: string;
      image: string;
      unitPrice: number;
      qty: number;
      lineTotal: number;
    }[];
  }, [draft, individualProducts, getMRP, getMainImage]);

  const customPerHamperTotal = selectedEntries.reduce((sum, e) => sum + e.lineTotal, 0);
  const effectiveOpenBoxQty = Math.max(1, customHamperBoxQty);
  const grandOpenTotal = customPerHamperTotal * effectiveOpenBoxQty;

  const handleAddOpenHamperToCart = async () => {
    if (selectedEntries.length === 0) {
      toast.error("Please select at least 1 product to put inside your hamper.");
      return;
    }

    for (const entry of selectedEntries) {
      const avail = getStock(entry.slug);
      const needed = entry.qty * effectiveOpenBoxQty;
      if (avail !== Infinity && needed > avail) {
        toast.error(
          `Only ${avail} unit(s) of "${entry.name}" are in stock (your hamper selection needs ${needed}).`
        );
        return;
      }
    }

    setAddingCustom(true);
    try {
      const packItems = selectedEntries.map((e) => `${e.name} × ${e.qty}`);
      const displayName = customHamperTitle.trim()
        ? `Custom Hamper — ${customHamperTitle.trim()}`
        : `Custom Open Mix Hamper (${draftItemCount} items)`;
      const coverImg = selectedEntries[0]?.image || hamperClassicFallback;

      await addToCart("custom-hamper", {
        qty: effectiveOpenBoxQty,
        variant: `custom_${Date.now().toString(36)}`,
        nameOverride: displayName,
        priceOverride: customPerHamperTotal,
        imageOverride: coverImg,
        packItems,
        moqOverride: 1,
      });
      setCustomHamperTitle("");
      clear();
      setCustomHamperBoxQty(1);
    } finally {
      setAddingCustom(false);
    }
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background Ornaments */}
      <div className="absolute top-24 left-1/4 w-80 h-80 bg-primary/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute top-1/2 right-1/4 w-96 h-96 bg-accent/5 rounded-full blur-[120px] pointer-events-none" />

      <Navbar />

      <div className="pt-28 pb-24 section-container relative z-10">
        {/* Back Link */}
        <Link
          to="/"
          className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors mb-6 group"
        >
          <ArrowLeft className="w-4 h-4 mr-2 transform group-hover:-translate-x-1 transition-transform" />
          Back to home
        </Link>

        {/* Page Header */}
        <div className="max-w-4xl mb-8">
          <Badge variant="default" className="mb-3 bg-primary text-primary-foreground font-semibold">
            <Sparkles className="w-3.5 h-3.5 mr-1" /> The Gifting Edit • 12 Filmi Hampers (₹400–₹1,500)
          </Badge>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl mb-4 leading-tight">
            Gifts With a <span className="text-gradient">Little Drama.</span>
          </h1>
          <p className="text-muted-foreground text-base sm:text-lg leading-relaxed max-w-3xl">
            Pick any of our <strong>12 curated Gift Hampers</strong> — each comes with a complimentary{" "}
            <strong>Window Jute Bag</strong> — and customize every Cookie Jar, Millet Jaggery Jar,
            Sticks Jar, FOMO Puff Packet, and Kunafa / Baklava box Subway-style!
          </p>
        </div>

        {/* Mode Switcher Tabs + Open Draft Notification */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8 pb-4 border-b border-border/60">
          <div className="inline-flex p-1 rounded-2xl bg-muted/60 border border-border/70">
            <button
              type="button"
              onClick={() => setBuilderMode("collection")}
              className={cn(
                "px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer flex items-center gap-2",
                builderMode === "collection"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Gift className="w-4 h-4" />
              The Gifting Edit (12 Hampers)
            </button>
            <button
              type="button"
              onClick={() => setBuilderMode("open")}
              className={cn(
                "px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer flex items-center gap-2",
                builderMode === "open"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Open Custom Mix
              {draftItemCount > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[10px] font-black">
                  {draftItemCount}
                </span>
              )}
            </button>
          </div>

          <div className="text-xs text-muted-foreground flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-primary shrink-0" />
            <span>
              Orders above <strong className="text-foreground">₹1,000</strong> get{" "}
              <strong className="text-primary">FREE Mumbai delivery</strong> • Above{" "}
              <strong className="text-foreground">₹1,200</strong> unlock a{" "}
              <strong className="text-primary">FREE Steel Bottle</strong>!
            </span>
          </div>
        </div>

        {/* =================================================================== */}
        {/* MODE 1: THE GIFTING EDIT — SUBWAY-STYLE SECTION DROPDOWN CUSTOMIZER */}
        {/* =================================================================== */}
        {builderMode === "collection" ? (
          <>
            <section id="subway-hamper-builder" className="scroll-mt-28 mb-16">
              <div className="bg-card/80 border border-primary/25 rounded-3xl p-4 sm:p-8 shadow-xl">
                {/* Step 1: Select Which Hamper You Want to Customize */}
                <div className="pb-6 mb-6 border-b border-border/60 space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div>
                      <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary mb-1">
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>Subway-Style Hamper Customizer</span>
                      </div>
                      <h2 className="font-display text-2xl sm:text-4xl text-foreground">
                        #{selectedHamper.number} {selectedHamper.name}
                      </h2>
                      <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                        {selectedHamper.totalItems} Items (includes Window Jute Bag) • MRP{" "}
                        <span className="line-through">{selectedHamper.mrpDisplay}</span> • Offer Price{" "}
                        <strong className="text-primary">₹{curatedSummary.offerPrice}</strong>{" "}
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          (Save {selectedHamper.saveDisplay})
                        </span>
                      </p>
                    </div>

                    {/* Subway Dropdown Switcher */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                      <div className="relative min-w-[270px] sm:min-w-[320px]">
                        <label
                          htmlFor="hamper-dropdown-select"
                          className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1"
                        >
                          Switch Hamper Pack
                        </label>
                        <div className="relative">
                          <select
                            id="hamper-dropdown-select"
                            value={selectedHamper.slug}
                            onChange={(e) => {
                              const found = GIFTING_EDIT_HAMPERS.find(
                                (h) => h.slug === e.target.value
                              );
                              if (found) handleSelectHamper(found, false);
                            }}
                            className="w-full appearance-none rounded-xl border border-primary/40 bg-background px-3.5 py-2.5 pr-9 text-xs sm:text-sm font-bold text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
                          >
                            {GIFTING_EDIT_HAMPERS.map((h) => (
                              <option key={h.slug} value={h.slug}>
                                #{h.number} {h.name} ({h.totalItems} items) — ₹{h.offerPrice}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-4 h-4 text-primary absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleResetHamperDefaults}
                        className="rounded-xl gap-1.5 text-xs sm:mt-4 h-10"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset Flavours
                      </Button>
                    </div>
                  </div>

                  {/* Quick Pill Bar 01..12 */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {GIFTING_EDIT_HAMPERS.map((h) => {
                      const active = h.slug === selectedHamper.slug;
                      return (
                        <button
                          key={h.slug}
                          type="button"
                          onClick={() => handleSelectHamper(h, false)}
                          className={cn(
                            "shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer",
                            active
                              ? "bg-primary text-primary-foreground border-primary shadow-sm"
                              : "bg-background border-border/70 text-muted-foreground hover:text-foreground hover:border-primary/40"
                          )}
                        >
                          #{h.number} {h.name} · ₹{h.offerPrice}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Main 12-Col Subway Layout */}
                <div className="grid lg:grid-cols-12 gap-8 items-start">
                  {/* LEFT (8 cols): Separate Collapsible Subway Dropdown Section per Component */}
                  <div className="lg:col-span-8 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Customize Each Section of #{selectedHamper.number} {selectedHamper.name} (
                        {selectedHamper.sections.length} Sections)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const allOpen = selectedHamper.sections.every(
                            (s) => expandedSections[s.id] !== false
                          );
                          const next: Record<string, boolean> = {};
                          selectedHamper.sections.forEach((s) => {
                            next[s.id] = !allOpen;
                          });
                          setExpandedSections(next);
                        }}
                        className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                      >
                        {selectedHamper.sections.every((s) => expandedSections[s.id] !== false)
                          ? "Collapse All Sections"
                          : "Expand All Sections"}
                      </button>
                    </div>

                    {selectedHamper.sections.map((section, idx) => {
                      const isExpanded = expandedSections[section.id] ?? true;
                      const options = dynamicFlavourOptions[section.kind] || [];
                      const activeSelectionsMap =
                        section.mode === "all_fixed" || section.mode === "included"
                          ? section.defaultSelections
                          : currentSelections[section.id] || {};
                      const selectedCount =
                        section.mode === "all_fixed" || section.mode === "included"
                          ? section.requiredQty
                          : getSectionSelectedCount(currentSelections, section.id);
                      const isSectionDone = selectedCount === section.requiredQty;

                      // Build concise label showing currently chosen flavour(s) in the dropdown header
                      const chosenLabels = Object.entries(activeSelectionsMap)
                        .filter(([, q]) => q > 0)
                        .map(([slug, q]) => {
                          const opt = options.find((o) => o.slug === slug);
                          if (!opt) return null;
                          return q > 1 ? `${opt.shortName} ×${q}` : opt.shortName;
                        })
                        .filter(Boolean) as string[];

                      return (
                        <div
                          key={section.id}
                          id={`hamper-section-${section.id}`}
                          className={cn(
                            "rounded-2xl border bg-background overflow-hidden transition-colors",
                            section.mode === "pick" && !isSectionDone
                              ? "border-amber-500/70 ring-1 ring-amber-500/20"
                              : "border-border/70"
                          )}
                        >
                          {/* Subway Section Dropdown Trigger Bar */}
                          <button
                            type="button"
                            onClick={() => toggleSectionExpanded(section.id)}
                            className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 bg-muted/25 hover:bg-muted/40 transition-colors text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={cn(
                                  "w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0",
                                  isSectionDone
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-amber-500 text-amber-950"
                                )}
                              >
                                {isSectionDone ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                              </span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="font-display font-bold text-sm sm:text-base text-foreground">
                                    {section.title}
                                  </h3>
                                  <Badge
                                    variant={isSectionDone ? "secondary" : "outline"}
                                    className={cn(
                                      "text-[10px] font-bold px-2 py-0",
                                      isSectionDone
                                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                                        : "border-amber-500/50 text-amber-600 dark:text-amber-400"
                                    )}
                                  >
                                    {section.mode === "included"
                                      ? "1 Included"
                                      : section.mode === "all_fixed"
                                      ? "All 4 Included"
                                      : `${selectedCount}/${section.requiredQty} Selected`}
                                  </Badge>
                                </div>
                                <p className="text-[11px] sm:text-xs text-muted-foreground truncate mt-0.5">
                                  {chosenLabels.length > 0
                                    ? chosenLabels.join(" + ")
                                    : section.subtitle}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span className="hidden sm:inline text-[11px] font-semibold text-primary">
                                {section.mode === "pick"
                                  ? isExpanded
                                    ? "Hide options"
                                    : "Change"
                                  : isExpanded
                                  ? "Hide"
                                  : "View"}
                              </span>
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4 text-muted-foreground" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-muted-foreground" />
                              )}
                            </div>
                          </button>

                          {/* Expandable Dropdown Drawer Contents */}
                          {isExpanded && (
                            <div className="p-4 sm:p-5 border-t border-border/50 space-y-3">
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <p className="text-xs text-muted-foreground font-medium">
                                  {section.subtitle}
                                </p>
                                {section.mode === "pick" &&
                                  section.requiredQty > 1 &&
                                  selectedCount > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => handleClearSection(section.id)}
                                      className="text-[11px] font-semibold text-destructive hover:underline cursor-pointer"
                                    >
                                      Clear section
                                    </button>
                                  )}
                              </div>

                              {/* Special Window Jute Bag View */}
                              {section.kind === "jute_bag" ? (
                                <div className="flex items-center gap-4 p-3.5 rounded-2xl border border-primary/30 bg-primary/5">
                                  <div className="w-16 h-16 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/70 flex items-center justify-center shrink-0">
                                    <WindowJuteBagArtwork className="w-12 h-12" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <h4 className="font-display font-bold text-sm text-foreground">
                                        Signature Window Jute Bag
                                      </h4>
                                      <Badge className="bg-emerald-600 text-white text-[10px] px-2 py-0">
                                        Included Free in Hamper
                                      </Badge>
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                      Eco-friendly woven jute bag with clear front display window (MRP ₹120).
                                    </p>
                                  </div>
                                </div>
                              ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  {options.map((opt) => {
                                    const qty = activeSelectionsMap[opt.slug] || 0;
                                    const isChosen = qty > 0;
                                    const isFixed = section.mode === "all_fixed";

                                    return (
                                      <div
                                        key={opt.slug}
                                        onClick={() => {
                                          if (isFixed) return;
                                          if (section.requiredQty === 1) {
                                            handlePickSingleOption(section.id, opt.slug);
                                          } else if (selectedCount < section.requiredQty) {
                                            handleAdjustMultiOption(
                                              section.id,
                                              opt.slug,
                                              1,
                                              section.requiredQty
                                            );
                                          }
                                        }}
                                        className={cn(
                                          "rounded-2xl border p-3 flex items-center gap-3 transition-colors",
                                          !isFixed && "cursor-pointer",
                                          isChosen
                                            ? "border-primary bg-primary/5 ring-1 ring-primary/30 shadow-sm"
                                            : "border-border/70 bg-card/50 hover:border-primary/40"
                                        )}
                                      >
                                        <div className="w-14 h-14 rounded-xl bg-muted/30 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                                          <img
                                            src={opt.image}
                                            alt={opt.name}
                                            loading="lazy"
                                            className="max-h-full w-auto object-contain"
                                          />
                                        </div>

                                        <div className="flex-1 min-w-0">
                                          <h4 className="font-display font-bold text-xs sm:text-sm text-foreground leading-snug line-clamp-1">
                                            {opt.name}
                                          </h4>
                                          <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                                            {opt.flavourNote}
                                          </p>
                                          <span className="inline-block text-[10px] font-semibold text-primary mt-1">
                                            Value MRP ₹{opt.hamperMrp}
                                          </span>
                                        </div>

                                        {/* Selection Control */}
                                        <div
                                          className="shrink-0"
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          {isFixed ? (
                                            <Badge className="bg-emerald-600 text-white text-[10px] px-2 py-0.5">
                                              ×1 Included
                                            </Badge>
                                          ) : section.requiredQty === 1 ? (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handlePickSingleOption(section.id, opt.slug)
                                              }
                                              className={cn(
                                                "px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer",
                                                isChosen
                                                  ? "bg-primary text-primary-foreground"
                                                  : "bg-background border border-primary/40 text-primary hover:bg-primary hover:text-primary-foreground"
                                              )}
                                            >
                                              {isChosen ? "✓ Selected" : "Select"}
                                            </button>
                                          ) : (
                                            <div className="flex items-center gap-1 bg-background border border-border rounded-xl p-0.5">
                                              <button
                                                type="button"
                                                disabled={qty === 0}
                                                onClick={() =>
                                                  handleAdjustMultiOption(
                                                    section.id,
                                                    opt.slug,
                                                    -1,
                                                    section.requiredQty
                                                  )
                                                }
                                                className="w-6 h-6 rounded-lg flex items-center justify-center hover:bg-muted disabled:opacity-30 cursor-pointer"
                                                aria-label="Decrease"
                                              >
                                                <Minus className="w-3 h-3" />
                                              </button>
                                              <span className="w-5 text-center text-xs font-bold">
                                                {qty}
                                              </span>
                                              <button
                                                type="button"
                                                disabled={selectedCount >= section.requiredQty}
                                                onClick={() =>
                                                  handleAdjustMultiOption(
                                                    section.id,
                                                    opt.slug,
                                                    1,
                                                    section.requiredQty
                                                  )
                                                }
                                                className="w-6 h-6 rounded-lg flex items-center justify-center hover:bg-muted disabled:opacity-30 cursor-pointer text-primary"
                                                aria-label="Increase"
                                              >
                                                <Plus className="w-3 h-3" />
                                              </button>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* RIGHT (4 cols): Sticky Summary Tray */}
                  <div className="lg:col-span-4 lg:sticky lg:top-28 bg-background border border-border/70 rounded-2xl p-5 space-y-4 shadow-md">
                    <div className="flex items-start justify-between gap-2 border-b border-border/50 pb-3">
                      <div className="flex items-center gap-2.5">
                        <Package className="w-5 h-5 text-primary shrink-0" />
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-primary block">
                            Hamper #{selectedHamper.number}
                          </span>
                          <h3 className="font-display text-lg font-bold text-foreground leading-tight">
                            {selectedHamper.name}
                          </h3>
                        </div>
                      </div>
                      <Badge variant="secondary" className="font-bold shrink-0">
                        {selectedHamper.totalItems} items
                      </Badge>
                    </div>

                    {/* Incomplete Warning */}
                    {!curatedSummary.isComplete && (
                      <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2 text-xs text-amber-700 dark:text-amber-400">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          Finish selecting flavours in{" "}
                          <strong>{curatedSummary.incompleteSections.length}</strong> section(s)
                          on the left before adding to cart.
                        </span>
                      </div>
                    )}

                    {/* Selected Items Breakdown */}
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {curatedSummary.itemsList.map((entry) => (
                        <div
                          key={`${entry.sectionId}-${entry.option.slug}`}
                          className="flex items-center gap-2.5 bg-card border border-border/50 rounded-xl p-2"
                        >
                          {entry.option.slug === "window-jute-bag" ? (
                            <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/30 flex items-center justify-center shrink-0">
                              <WindowJuteBagArtwork className="w-7 h-7" />
                            </div>
                          ) : (
                            <img
                              src={entry.option.image}
                              alt={entry.option.name}
                              className="w-9 h-9 object-contain rounded-lg bg-background p-0.5 shrink-0"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-foreground truncate">
                              {entry.option.name}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {entry.sectionTitle} • Qty ×{entry.qty}
                            </p>
                          </div>
                          <span className="text-[11px] font-bold text-muted-foreground shrink-0">
                            ₹{entry.option.hamperMrp * entry.qty}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Gift Note */}
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 block">
                        Gift Message / Tag (Optional)
                      </label>
                      <Input
                        placeholder="e.g. Happy Birthday Rohan!"
                        value={curatedGiftNote}
                        onChange={(e) => setCuratedGiftNote(e.target.value)}
                        className="h-9 text-xs rounded-xl bg-card"
                      />
                    </div>

                    {/* Pricing Breakdown */}
                    <div className="border-t border-border/50 pt-3 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-muted-foreground">
                          Number of Hampers
                        </span>
                        <CartCounter
                          value={curatedBoxQty}
                          min={1}
                          onIncrement={() => setCuratedBoxQty((q) => q + 1)}
                          onDecrement={() => setCuratedBoxQty((q) => Math.max(1, q - 1))}
                          size="sm"
                        />
                      </div>

                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Total Selected MRP</span>
                        <span className="line-through">
                          ₹{(curatedSummary.computedMrp * curatedBoxQty).toFixed(0)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                        <span>Hamper Savings ({curatedSummary.savePct}% OFF)</span>
                        <span>-₹{(curatedSummary.totalSaved * curatedBoxQty).toFixed(0)}</span>
                      </div>

                      <div className="flex items-center justify-between font-display text-xl pt-2 border-t border-border/40">
                        <span>Offer Total</span>
                        <span className="text-gradient font-black">
                          ₹{(curatedSummary.offerPrice * curatedBoxQty).toFixed(0)}
                        </span>
                      </div>
                      <p className="text-[10px] text-muted-foreground">
                        MRP varies with puff choices; your offer price of ₹{curatedSummary.offerPrice}{" "}
                        stays fixed.
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="hero"
                      disabled={addingCurated}
                      onClick={handleAddCuratedHamperToCart}
                      className="w-full py-5 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-primary/20 cursor-pointer"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      {addingCurated
                        ? "Adding Hamper..."
                        : `Add Hamper to Cart — ₹${curatedSummary.offerPrice * curatedBoxQty}`}
                    </Button>
                  </div>
                </div>
              </div>
            </section>

            {/* ================================================================= */}
            {/* ALL 12 GIFTING EDIT HAMPERS GRID                                  */}
            {/* ================================================================= */}
            <section className="mb-12">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-primary">
                    The Collection • ₹400–₹1,500
                  </span>
                  <h2 className="font-display text-3xl sm:text-4xl text-foreground mt-1">
                    All 12 Filmi <span className="text-gradient">Gift Hampers</span>
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Every hamper includes a Window Jute Bag (counts include the bag). Click any hamper to choose its flavours.
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {GIFTING_EDIT_HAMPERS.map((hamper) => {
                  const isActive = hamper.slug === selectedHamper.slug;
                  const liveOfferPrice =
                    (getMRP ? getMRP(hamper.slug) : 0) || hamper.offerPrice;
                  const displayImg =
                    (getMainImage ? getMainImage(hamper.slug) : "") || hamper.image;

                  return (
                    <div
                      key={hamper.slug}
                      className={cn(
                        "group bg-card border rounded-3xl p-5 flex flex-col justify-between shadow-md transition-colors relative overflow-hidden",
                        isActive
                          ? "border-primary ring-2 ring-primary/25 shadow-primary/10"
                          : "border-border/60 hover:border-primary/40"
                      )}
                    >
                      <div>
                        {/* Badges */}
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <Badge
                            variant="secondary"
                            className="bg-primary/15 text-primary font-black text-xs px-2.5 py-0.5"
                          >
                            #{hamper.number} · {String(hamper.totalItems).padStart(2, "0")} ITEMS
                          </Badge>
                          <Badge className="bg-emerald-600/90 text-white text-[10px] font-bold px-2 py-0.5">
                            SAVE {hamper.saveDisplay}
                          </Badge>
                        </div>

                        {/* Image */}
                        <div className="relative h-48 mb-4 rounded-2xl bg-muted/25 overflow-hidden flex items-center justify-center">
                          <img
                            src={displayImg}
                            alt={hamper.name}
                            loading="lazy"
                            className="h-full w-auto object-contain p-3 group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>

                        {/* Title */}
                        <h3 className="font-display text-2xl font-bold text-foreground leading-snug">
                          {hamper.name}
                        </h3>

                        {/* Contents bullets from PDF */}
                        <ul className="mt-3 mb-5 space-y-1.5 text-xs text-muted-foreground">
                          {hamper.contentsBullets.map((line, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                              <span>{line}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        {/* MRP & Offer */}
                        <div className="flex items-baseline justify-between border-t border-border/50 pt-3.5 mb-4">
                          <div>
                            <span className="text-[11px] uppercase tracking-wider text-muted-foreground block">
                              MRP{" "}
                              <span className="line-through font-semibold">
                                {hamper.mrpDisplay}
                              </span>
                            </span>
                            <span className="text-2xl font-display font-black text-foreground">
                              ₹{liveOfferPrice}
                            </span>
                          </div>
                          <span className="text-[11px] font-semibold text-primary">
                            Fixed Offer Price
                          </span>
                        </div>

                        <Button
                          type="button"
                          variant={isActive ? "hero" : "outline"}
                          onClick={() => handleSelectHamper(hamper, true)}
                          className={cn(
                            "w-full py-5 rounded-2xl font-bold flex items-center justify-center gap-2 cursor-pointer",
                            !isActive &&
                              "border-primary/40 text-primary hover:bg-primary hover:text-primary-foreground"
                          )}
                        >
                          <SlidersHorizontal className="w-4 h-4" />
                          {isActive ? "Currently Customizing Above ▲" : "Customize Flavours & Add"}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* PDF Page 15 Footnotes */}
              <div className="mt-10 rounded-2xl border border-border/60 bg-muted/25 p-5 text-xs text-muted-foreground space-y-1.5">
                <p className="font-bold text-foreground uppercase tracking-wider text-[11px] mb-2">
                  The Fine Print (Good to Know)
                </p>
                <p>• Each packet, cookie/sticks jar, 4-piece sweet box, and window jute bag counts as one item.</p>
                <p>• MRP varies slightly with roasted puff choices (₹60–₹70); your hamper offer price stays fixed.</p>
                <p>• “All 4” includes one packet of each roasted puff flavour. Window jute bag MRP: ₹120.</p>
                <p>• Actual products follow listed contents; festive ribbon & packaging styling may vary.</p>
              </div>
            </section>
          </>
        ) : (
          /* ================================================================= */
          /* MODE 2: OPEN CUSTOM MIX (Any Individual Products at MRP)          */
          /* ================================================================= */
          <section id="open-custom-builder" className="scroll-mt-28 mb-20">
            <div className="bg-card/80 border border-primary/25 rounded-3xl p-5 sm:p-8 shadow-xl">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 mb-6 border-b border-border/60">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary mb-1">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Open Mix-and-Match Customizer</span>
                  </div>
                  <h2 className="font-display text-3xl sm:text-4xl text-foreground">
                    Build Any Custom Combo
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Want a completely custom mix outside our 12 Gifting Edit hampers? Pick any combination below!
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setBuilderMode("collection")}
                  className="rounded-xl self-start lg:self-auto"
                >
                  ← Back to 12 Gifting Edit Hampers
                </Button>
              </div>

              <div className="grid lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-8 space-y-5">
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        1. Pick Your Products ({individualProducts.length} Individual Products Available)
                      </span>
                      <div className="relative sm:w-64">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          placeholder="Search puffs, cookies, sticks..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-9 h-9 rounded-xl bg-background text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {availableCategories.map((cat) => {
                        const active = selectedCategory === cat;
                        const count =
                          cat === "all"
                            ? individualProducts.length
                            : individualProducts.filter((p) => p.category === cat).length;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setSelectedCategory(cat)}
                            className={cn(
                              "px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer border",
                              active
                                ? "bg-primary text-primary-foreground border-primary shadow-sm"
                                : "bg-background border-border/70 text-muted-foreground hover:text-foreground hover:border-primary/40"
                            )}
                          >
                            {CATEGORY_LABELS[cat] || cat} ({count})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {filteredIndividuals.length === 0 ? (
                    <div className="p-10 text-center rounded-2xl border border-border/50 bg-background/50 text-muted-foreground text-sm">
                      No matching products found. Try clearing your search or choosing &ldquo;All Products&rdquo;.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                      {filteredIndividuals.map((p) => {
                        const soldOut = isSoldOut(p.slug);
                        const avail = getStock(p.slug);
                        const mrp = getMRP ? getMRP(p.slug) : p.price;
                        const img = (getMainImage ? getMainImage(p.slug) : null) || p.image;
                        const chosenQty = draft[p.slug] || 0;
                        const maxPerBox =
                          avail === Infinity ? 99 : Math.floor(avail / effectiveOpenBoxQty);
                        const isAtMax = chosenQty >= maxPerBox;

                        return (
                          <div
                            key={p.slug}
                            className={cn(
                              "rounded-2xl border p-3.5 flex flex-col justify-between transition-colors bg-background",
                              chosenQty > 0
                                ? "border-primary ring-1 ring-primary/30 shadow-md shadow-primary/10"
                                : "border-border/60 hover:border-primary/30",
                              soldOut && "opacity-60"
                            )}
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2 mb-2">
                                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                                  {CATEGORY_LABELS[p.category] || p.category}
                                </span>
                                {soldOut ? (
                                  <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                                    Sold Out
                                  </Badge>
                                ) : chosenQty > 0 ? (
                                  <Badge className="bg-primary text-primary-foreground text-[10px] px-2 py-0 font-bold">
                                    ×{chosenQty} in hamper
                                  </Badge>
                                ) : null}
                              </div>

                              <div className="h-28 rounded-xl bg-muted/20 flex items-center justify-center p-2 mb-3 overflow-hidden">
                                <img
                                  src={img}
                                  alt={p.name}
                                  className="max-h-full w-auto object-contain"
                                  loading="lazy"
                                />
                              </div>

                              <h3 className="font-display font-bold text-sm text-foreground leading-snug line-clamp-2">
                                {p.name}
                              </h3>
                              {p.tagline && (
                                <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                                  {p.tagline}
                                </p>
                              )}
                            </div>

                            <div className="mt-3 pt-2.5 border-t border-border/40 flex items-center justify-between gap-2">
                              <span className="font-display font-extrabold text-sm text-foreground">
                                ₹{mrp}
                              </span>

                              {soldOut ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled
                                  variant="outline"
                                  className="h-8 rounded-xl text-xs"
                                >
                                  Sold Out
                                </Button>
                              ) : chosenQty > 0 ? (
                                <CartCounter
                                  value={chosenQty}
                                  min={0}
                                  max={maxPerBox}
                                  onIncrement={() => {
                                    if (!isAtMax) addItem(p.slug, 1);
                                  }}
                                  onDecrement={() => setItemQty(p.slug, chosenQty - 1)}
                                  size="sm"
                                />
                              ) : (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => addItem(p.slug, 1)}
                                  className="h-8 px-3 rounded-xl text-xs font-bold border-primary/40 text-primary hover:bg-primary hover:text-primary-foreground gap-1 cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  Add
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Sticky Open Tray */}
                <div className="lg:col-span-4 lg:sticky lg:top-28 bg-background border border-border/70 rounded-2xl p-5 space-y-4 shadow-md">
                  <div className="flex items-center justify-between border-b border-border/50 pb-3">
                    <div className="flex items-center gap-2">
                      <Package className="w-5 h-5 text-primary" />
                      <h3 className="font-display text-xl font-bold text-foreground">
                        Open Hamper Tray
                      </h3>
                    </div>
                    <Badge variant="secondary" className="font-bold">
                      {draftItemCount} {draftItemCount === 1 ? "item" : "items"}
                    </Badge>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 block">
                      Hamper Label / Gift Note (Optional)
                    </label>
                    <Input
                      placeholder="e.g. Diwali Box, Movie Night Mix..."
                      value={customHamperTitle}
                      onChange={(e) => setCustomHamperTitle(e.target.value)}
                      className="h-9 text-xs rounded-xl bg-card"
                    />
                  </div>

                  {selectedEntries.length === 0 ? (
                    <div className="py-8 px-3 text-center rounded-xl bg-muted/20 border border-dashed border-border">
                      <Gift className="w-8 h-8 mx-auto text-primary/50 mb-2" />
                      <p className="text-xs font-semibold text-foreground">Your tray is empty</p>
                      <p className="text-[11px] text-muted-foreground mt-1">
                        Click <strong className="text-primary">+ Add</strong> on any product on the left!
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                      {selectedEntries.map((entry) => (
                        <div
                          key={entry.slug}
                          className="flex items-center justify-between gap-2.5 bg-card border border-border/50 rounded-xl p-2.5"
                        >
                          <img
                            src={entry.image}
                            alt={entry.name}
                            className="w-10 h-10 object-contain rounded-lg bg-background p-0.5 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-foreground truncate">
                              {entry.name}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              ₹{entry.unitPrice} × {entry.qty} = ₹{entry.lineTotal}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setItemQty(entry.slug, entry.qty - 1)}
                              className="w-6 h-6 rounded-md border border-border flex items-center justify-center hover:bg-muted text-xs"
                              aria-label="Decrease"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-5 text-center text-xs font-bold">{entry.qty}</span>
                            <button
                              type="button"
                              onClick={() => addItem(entry.slug, 1)}
                              className="w-6 h-6 rounded-md border border-border flex items-center justify-center hover:bg-muted text-xs"
                              aria-label="Increase"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setItemQty(entry.slug, 0)}
                              className="w-6 h-6 rounded-md text-muted-foreground hover:text-destructive flex items-center justify-center ml-0.5"
                              aria-label="Remove"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="border-t border-border/50 pt-3 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-muted-foreground">Number of Hampers</span>
                      <CartCounter
                        value={effectiveOpenBoxQty}
                        min={1}
                        onIncrement={() => setCustomHamperBoxQty((q) => q + 1)}
                        onDecrement={() => setCustomHamperBoxQty((q) => Math.max(1, q - 1))}
                        size="sm"
                      />
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Price per Hamper</span>
                      <span className="font-bold text-foreground">
                        ₹{customPerHamperTotal.toFixed(0)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between font-display text-xl pt-2 border-t border-border/40">
                      <span>Total</span>
                      <span className="text-gradient font-black">
                        ₹{grandOpenTotal.toFixed(0)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <Button
                      type="button"
                      variant="hero"
                      disabled={selectedEntries.length === 0 || addingCustom}
                      onClick={handleAddOpenHamperToCart}
                      className="w-full py-5 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-primary/20 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {addingCustom
                        ? "Adding Hamper..."
                        : `Add Custom Hamper to Cart — ₹${grandOpenTotal}`}
                    </Button>

                    {selectedEntries.length > 0 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={clear}
                        className="w-full text-xs text-muted-foreground hover:text-destructive rounded-xl"
                      >
                        Clear Selected Products
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>

      <Footer />
    </div>
  );
}
