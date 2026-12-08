import { useState, useMemo, useEffect, useCallback } from "react";
import {
  Gift,
  Plus,
  Minus,
  ArrowLeft,
  Package,
  Sparkles,
  Search,
  Trash2,
  CheckCircle2,
  SlidersHorizontal,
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
import { SubwayHamperModal, VegBadgeIcon } from "@/components/SubwayHamperModal";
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

export default function HampersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToCart, items: cartItems } = useCart();
  const { isSoldOut, getMRP, getMainImage, getStock } = useInventory();
  const { products } = useProducts();
  const { draft, totalItems: draftItemCount, setItemQty, addItem, clear } = useHamperDraft();

  // Tab mode: "collection" (The Gifting Edit 12 hampers) vs "open" (Open Custom Mix)
  const initialTab = searchParams.get("tab") === "custom" ? "open" : "collection";
  const [builderMode, setBuilderMode] = useState<"collection" | "open">(initialTab);
  const [priceFilter, setPriceFilter] = useState<"all" | "under_700" | "700_1200" | "1200_plus">("all");
  const [hamperSearch, setHamperSearch] = useState("");

  // Active modal hamper slug (null = modal closed)
  const paramHamperSlug = searchParams.get("hamper");
  const [activeModalSlug, setActiveModalSlug] = useState<string | null>(() => {
    if (paramHamperSlug && GIFTING_EDIT_HAMPERS.some((h) => h.slug === paramHamperSlug)) {
      return paramHamperSlug;
    }
    return null;
  });

  useEffect(() => {
    if (paramHamperSlug && GIFTING_EDIT_HAMPERS.some((h) => h.slug === paramHamperSlug)) {
      setBuilderMode("collection");
      setActiveModalSlug(paramHamperSlug);
    }
  }, [paramHamperSlug]);

  const activeModalHamper: GiftingHamper | null = useMemo(() => {
    if (!activeModalSlug) return null;
    return GIFTING_EDIT_HAMPERS.find((h) => h.slug === activeModalSlug) || null;
  }, [activeModalSlug]);

  // Separate individual products (enrich customizer + Open Mix)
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
          category: p.category as string,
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

  // Build flavour options map with live images + any custom individual products added in Admin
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

    const existingSlugs = new Set(Object.values(map).flatMap((arr) => arr.map((o) => o.slug)));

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

  // Selection state per hamper slug so switching or reopening preserves choices
  const [selectionsByHamper, setSelectionsByHamper] = useState<
    Record<string, HamperSelections>
  >(() => {
    const initial: Record<string, HamperSelections> = {};
    for (const h of GIFTING_EDIT_HAMPERS) {
      initial[h.slug] = buildDefaultSelections(h);
    }
    return initial;
  });

  const [curatedGiftNote, setCuratedGiftNote] = useState("");
  const [curatedBoxQty, setCuratedBoxQty] = useState(1);
  const [addingCurated, setAddingCurated] = useState(false);

  const currentSelections: HamperSelections = useMemo(() => {
    if (!activeModalHamper) return {};
    return (
      selectionsByHamper[activeModalHamper.slug] || buildDefaultSelections(activeModalHamper)
    );
  }, [selectionsByHamper, activeModalHamper]);

  const openHamperCustomizer = useCallback(
    (hamper: GiftingHamper) => {
      setCuratedBoxQty(1);
      setCuratedGiftNote("");
      setActiveModalSlug(hamper.slug);
      setSearchParams({ hamper: hamper.slug }, { replace: true });
    },
    [setSearchParams]
  );

  const closeHamperCustomizer = useCallback(() => {
    setActiveModalSlug(null);
    if (searchParams.has("hamper")) {
      searchParams.delete("hamper");
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handlePickSingleOption = useCallback(
    (sectionId: string, optionSlug: string) => {
      if (!activeModalHamper) return;
      setSelectionsByHamper((prev) => ({
        ...prev,
        [activeModalHamper.slug]: {
          ...(prev[activeModalHamper.slug] || buildDefaultSelections(activeModalHamper)),
          [sectionId]: { [optionSlug]: 1 },
        },
      }));
    },
    [activeModalHamper]
  );

  const handleAdjustMultiOption = useCallback(
    (sectionId: string, optionSlug: string, delta: number, maxTotal: number) => {
      if (!activeModalHamper) return;
      setSelectionsByHamper((prev) => {
        const curHamperMap =
          prev[activeModalHamper.slug] || buildDefaultSelections(activeModalHamper);
        const curSecMap = { ...(curHamperMap[sectionId] || {}) };
        const currentQty = curSecMap[optionSlug] || 0;
        const totalSelected = Object.values(curSecMap).reduce((s, n) => s + n, 0);

        if (delta > 0) {
          if (totalSelected >= maxTotal) {
            toast.info(`Maximum ${maxTotal} items allowed here — remove one to swap.`);
            return prev;
          }
          curSecMap[optionSlug] = currentQty + delta;
        } else {
          const next = Math.max(0, currentQty + delta);
          if (next === 0) delete curSecMap[optionSlug];
          else curSecMap[optionSlug] = next;
        }

        return {
          ...prev,
          [activeModalHamper.slug]: {
            ...curHamperMap,
            [sectionId]: curSecMap,
          },
        };
      });
    },
    [activeModalHamper]
  );

  const handleClearSection = useCallback(
    (sectionId: string) => {
      if (!activeModalHamper) return;
      setSelectionsByHamper((prev) => ({
        ...prev,
        [activeModalHamper.slug]: {
          ...(prev[activeModalHamper.slug] || buildDefaultSelections(activeModalHamper)),
          [sectionId]: {},
        },
      }));
    },
    [activeModalHamper]
  );

  const handleResetHamperDefaults = useCallback(() => {
    if (!activeModalHamper) return;
    setSelectionsByHamper((prev) => ({
      ...prev,
      [activeModalHamper.slug]: buildDefaultSelections(activeModalHamper),
    }));
    toast.success(`Reset "${activeModalHamper.name}" to recommended flavours.`);
  }, [activeModalHamper]);

  // Resolve active modal summary + live MRP
  const modalSummary = useMemo(() => {
    if (!activeModalHamper) {
      return {
        itemsList: [] as { sectionId: string; option: HamperOptionItem; qty: number }[],
        incompleteSections: [] as string[],
        isComplete: true,
        computedMrp: 0,
        offerPrice: 0,
      };
    }

    const itemsList: { sectionId: string; option: HamperOptionItem; qty: number }[] = [];
    const incompleteSections: string[] = [];
    let computedMrp = 0;

    for (const sec of activeModalHamper.sections) {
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
        itemsList.push({ sectionId: sec.id, option: opt, qty });
      }
    }

    const offerPrice =
      (getMRP ? getMRP(activeModalHamper.slug) : 0) || activeModalHamper.offerPrice;

    return {
      itemsList,
      incompleteSections,
      isComplete: incompleteSections.length === 0,
      computedMrp,
      offerPrice,
    };
  }, [activeModalHamper, currentSelections, dynamicFlavourOptions, getMRP]);

  const handleAddModalHamperToCart = async () => {
    if (!activeModalHamper) return;
    if (!modalSummary.isComplete) {
      const firstIncompleteId = modalSummary.incompleteSections[0];
      const sec = activeModalHamper.sections.find((s) => s.id === firstIncompleteId);
      document
        .getElementById(`modal-hamper-section-${firstIncompleteId}`)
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
      const packItems = modalSummary.itemsList.map(
        (entry) => `${entry.option.name} × ${entry.qty}`
      );
      if (curatedGiftNote.trim()) {
        packItems.push(`Gift Note: "${curatedGiftNote.trim()}"`);
      }

      await addToCart(activeModalHamper.slug, {
        qty: curatedBoxQty,
        variant: "single",
        nameOverride: `#${activeModalHamper.number} ${activeModalHamper.name}`,
        priceOverride: modalSummary.offerPrice,
        imageOverride:
          (getMainImage ? getMainImage(activeModalHamper.slug) : "") || activeModalHamper.image,
        packItems,
        moqOverride: 1,
      });
      closeHamperCustomizer();
    } finally {
      setAddingCurated(false);
    }
  };

  // Filtered list of the 12 hampers
  const filteredHampers = useMemo(() => {
    return GIFTING_EDIT_HAMPERS.filter((h) => {
      if (priceFilter === "under_700" && h.offerPrice > 700) return false;
      if (priceFilter === "700_1200" && (h.offerPrice < 700 || h.offerPrice > 1200)) return false;
      if (priceFilter === "1200_plus" && h.offerPrice < 1200) return false;
      if (hamperSearch.trim()) {
        const q = hamperSearch.toLowerCase();
        return (
          h.name.toLowerCase().includes(q) ||
          h.number.includes(q) ||
          h.contentsBullets.some((b) => b.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [priceFilter, hamperSearch]);

  // Cart qty tracker per hamper slug
  const cartQtyByHamperSlug = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of cartItems) {
      counts[item.product_slug] = (counts[item.product_slug] || 0) + item.quantity;
    }
    return counts;
  }, [cartItems]);

  // ============================================================================
  // OPEN CUSTOM MIX LOGIC (for users adding individual items via + Add to Hamper)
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
      <div className="absolute top-24 left-1/4 w-80 h-80 bg-primary/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute top-1/2 right-1/4 w-96 h-96 bg-accent/5 rounded-full blur-[120px] pointer-events-none" />

      <Navbar />

      <div className="pt-28 pb-24 section-container relative z-10">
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
            <Sparkles className="w-3.5 h-3.5 mr-1" /> The Gifting Edit • 12 Hampers (₹400–₹1,500)
          </Badge>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl mb-3 leading-tight">
            Gifts With a <span className="text-gradient">Little Drama.</span>
          </h1>
          <p className="text-muted-foreground text-base sm:text-lg leading-relaxed max-w-3xl">
            Every hamper includes a complimentary <strong>Window Jute Bag</strong>. Tap{" "}
            <strong className="text-emerald-700 dark:text-emerald-400">ADD +</strong> on any hamper below
            to pick every Cookie Jar, Millet Jaggery Jar, Sticks Jar, FOMO Puff Packet, and Kunafa / Baklava
            flavour inside!
          </p>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-7 pb-4 border-b border-border/60">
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

        {builderMode === "collection" ? (
          <>
            {/* Filter & Search Bar (Subway Menu Filter feel) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-7">
              <div className="flex items-center gap-2 flex-wrap">
                {[
                  { id: "all", label: "All 12 Hampers" },
                  { id: "under_700", label: "₹400 – ₹700" },
                  { id: "700_1200", label: "₹800 – ₹1,200" },
                  { id: "1200_plus", label: "₹1,200 – ₹1,500" },
                ].map((tab) => {
                  const active = priceFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPriceFilter(tab.id as any)}
                      className={cn(
                        "px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer",
                        active
                          ? "bg-emerald-700 text-white border-emerald-700 shadow-xs"
                          : "bg-card border-border/70 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative sm:w-64">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search hamper or item..."
                  value={hamperSearch}
                  onChange={(e) => setHamperSearch(e.target.value)}
                  className="pl-9 h-9 rounded-xl bg-card text-xs"
                />
              </div>
            </div>

            {/* Zomato/Subway Menu Cards for All 12 Hampers */}
            {filteredHampers.length === 0 ? (
              <div className="p-12 text-center rounded-2xl border border-border/60 bg-card/60 text-muted-foreground text-sm">
                No hampers match your search filter.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4 sm:gap-5 mb-12">
                {filteredHampers.map((hamper) => {
                  const liveOfferPrice =
                    (getMRP ? getMRP(hamper.slug) : 0) || hamper.offerPrice;
                  const displayImg =
                    (getMainImage ? getMainImage(hamper.slug) : "") || hamper.image;
                  const inCartCount = cartQtyByHamperSlug[hamper.slug] || 0;

                  return (
                    <div
                      key={hamper.slug}
                      onClick={() => openHamperCustomizer(hamper)}
                      className="group bg-card border border-border/70 hover:border-emerald-600/50 rounded-2xl sm:rounded-3xl p-4 sm:p-5 flex items-start justify-between gap-4 shadow-xs hover:shadow-md transition-all cursor-pointer"
                    >
                      {/* Left Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1.5">
                          <VegBadgeIcon className="w-4 h-4" />
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-muted text-foreground">
                            #{hamper.number} · {String(hamper.totalItems).padStart(2, "0")} ITEMS
                          </span>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-600/15 text-emerald-700 dark:text-emerald-400">
                            SAVE {hamper.saveDisplay}
                          </span>
                          {inCartCount > 0 && (
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-primary/15 text-primary">
                              In Cart ×{inCartCount}
                            </span>
                          )}
                        </div>

                        <h2 className="font-display text-lg sm:text-xl font-bold text-foreground leading-snug group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                          {hamper.name}
                        </h2>

                        {/* Price row matching Subway Zomato card */}
                        <div className="flex items-baseline gap-2 mt-1 mb-2.5">
                          <span className="text-xs text-muted-foreground line-through">
                            {hamper.mrpDisplay}
                          </span>
                          <span className="text-base sm:text-lg font-extrabold text-emerald-700 dark:text-emerald-400">
                            Offer ₹{liveOfferPrice}
                          </span>
                        </div>

                        {/* Contents List */}
                        <ul className="space-y-1 text-xs text-muted-foreground">
                          {hamper.contentsBullets.map((line, i) => (
                            <li key={i} className="leading-snug flex items-start gap-1.5">
                              <span className="text-emerald-600 font-bold">•</span>
                              <span>{line}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Right Thumbnail + Overlapping Subway ADD + Button */}
                      <div className="flex flex-col items-center shrink-0 w-28 sm:w-32">
                        <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-muted/30 border border-border/50 overflow-hidden flex items-center justify-center">
                          <img
                            src={displayImg}
                            alt={hamper.name}
                            loading="lazy"
                            className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openHamperCustomizer(hamper);
                          }}
                          className="-mt-4 relative z-10 w-24 sm:w-28 h-9 rounded-xl bg-white dark:bg-zinc-900 border-2 border-emerald-600 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-700 hover:text-white font-black text-sm shadow-md flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        >
                          <span>ADD</span>
                          <Plus className="w-3.5 h-3.5 stroke-[3]" />
                        </button>
                        <span className="text-[11px] font-medium text-muted-foreground mt-1">
                          customisable
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* PDF Page 15 Footnotes */}
            <div className="rounded-2xl border border-border/60 bg-muted/25 p-5 text-xs text-muted-foreground space-y-1.5">
              <p className="font-bold text-foreground uppercase tracking-wider text-[11px] mb-2">
                The Fine Print (Good to Know)
              </p>
              <p>• Each packet, cookie/sticks jar, 4-piece sweet box, and window jute bag counts as one item.</p>
              <p>• MRP varies slightly with roasted puff choices (₹60–₹70); your hamper offer price stays fixed.</p>
              <p>• “All 4” includes one packet of each roasted puff flavour. Window jute bag MRP: ₹120.</p>
              <p>• Actual products follow listed contents; festive ribbon &amp; packaging styling may vary.</p>
            </div>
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

      {/* Zomato / Subway Style Customization Modal */}
      <SubwayHamperModal
        hamper={activeModalHamper}
        isOpen={Boolean(activeModalHamper)}
        onClose={closeHamperCustomizer}
        flavourOptions={dynamicFlavourOptions}
        selections={currentSelections}
        onPickSingle={handlePickSingleOption}
        onAdjustMulti={handleAdjustMultiOption}
        onClearSection={handleClearSection}
        onResetDefaults={handleResetHamperDefaults}
        boxQty={curatedBoxQty}
        onBoxQtyChange={setCuratedBoxQty}
        giftNote={curatedGiftNote}
        onGiftNoteChange={setCuratedGiftNote}
        offerPrice={modalSummary.offerPrice}
        computedMrp={modalSummary.computedMrp}
        isComplete={modalSummary.isComplete}
        incompleteSectionIds={modalSummary.incompleteSections}
        adding={addingCurated}
        onAddToCart={handleAddModalHamperToCart}
        hamperImage={
          activeModalHamper
            ? (getMainImage ? getMainImage(activeModalHamper.slug) : "") ||
              activeModalHamper.image
            : hamperClassicFallback
        }
      />

      <Footer />
    </div>
  );
}
