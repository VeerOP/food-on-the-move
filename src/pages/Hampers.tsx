import { useState, useMemo } from "react";
import { motion } from "framer-motion";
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
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useCart } from "@/hooks/use-cart";
import { useInventory } from "@/lib/inventory";
import { CATALOG, CatalogProduct } from "@/lib/catalog";
import { useProducts } from "@/lib/products";
import { useHamperDraft } from "@/lib/hamperDraft";
import { CartCounter } from "@/components/CartCounter";
import { toast } from "sonner";
import hamperClassicFallback from "@/assets/hamper-classic.webp";
import { cn } from "@/lib/utils";

const CATEGORY_LABELS: Record<string, string> = {
  all: "All Products",
  puffs: "Roasted Puffs",
  cookies: "Cookies",
  sticks: "Crunchy Sticks",
  sweets: "Sweets & Baklava",
  accessories: "Accessories",
};

export default function HampersPage() {
  const { addToCart } = useCart();
  const { isSoldOut, getMRP, getMainImage, getStock } = useInventory();
  const { products } = useProducts();
  const { draft, totalItems: draftItemCount, setItemQty, addItem, clear } = useHamperDraft();

  // Separate individual products (selectable for hampers) and curated hampers
  const allCatalogProducts = useMemo(() => {
    if (products.length > 0) {
      return products.map((p) => ({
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
    return Object.values(CATALOG).map((p) => ({ ...p, netWeight: undefined as string | undefined }));
  }, [products]);

  const hampers = useMemo(
    () => allCatalogProducts.filter((p) => p.isHamper),
    [allCatalogProducts]
  );

  const individualProducts = useMemo(
    () => allCatalogProducts.filter((p) => !p.isHamper),
    [allCatalogProducts]
  );

  // Dynamic category tabs based on individual products
  const availableCategories = useMemo(() => {
    const cats = new Set<string>(["all"]);
    individualProducts.forEach((p) => {
      if (p.category) cats.add(p.category);
    });
    return Array.from(cats);
  }, [individualProducts]);

  // Subway-style builder state
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [customHamperTitle, setCustomHamperTitle] = useState("");
  const [customHamperBoxQty, setCustomHamperBoxQty] = useState(1);
  const [targetCuratedHamper, setTargetCuratedHamper] = useState<(CatalogProduct & { netWeight?: string }) | null>(null);
  const [addingCustom, setAddingCustom] = useState(false);

  // Quantities for direct curated hamper cards
  const [quantities, setQuantities] = useState<Record<string, number>>({});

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

  // Selected items resolved with live prices and product objects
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
  const effectiveBoxQty = targetCuratedHamper
    ? Math.max(targetCuratedHamper.moq ?? 1, customHamperBoxQty)
    : Math.max(1, customHamperBoxQty);
  const effectivePerHamperPrice = targetCuratedHamper
    ? (getMRP ? getMRP(targetCuratedHamper.slug) : targetCuratedHamper.price)
    : customPerHamperTotal;
  const grandCustomTotal = effectivePerHamperPrice * effectiveBoxQty;

  const handleSelectCuratedToCustomize = (hamper: CatalogProduct) => {
    setTargetCuratedHamper(hamper);
    setCustomHamperBoxQty(hamper.moq ?? 1);
    const builderEl = document.getElementById("subway-hamper-builder");
    builderEl?.scrollIntoView({ behavior: "smooth", block: "start" });
    toast.info(`Customizing "${hamper.name}" — pick any products below!`);
  };

  const handleAddBuiltHamperToCart = async () => {
    if (selectedEntries.length === 0) {
      toast.error("Please select at least 1 product to put inside your hamper.");
      return;
    }

    // Validate stock for all selected items * effectiveBoxQty
    for (const entry of selectedEntries) {
      const avail = getStock(entry.slug);
      const needed = entry.qty * effectiveBoxQty;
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

      if (targetCuratedHamper) {
        await addToCart(targetCuratedHamper.slug, {
          qty: effectiveBoxQty,
          variant: "single",
          packItems,
        });
        setTargetCuratedHamper(null);
      } else {
        const displayName = customHamperTitle.trim()
          ? `Custom Hamper — ${customHamperTitle.trim()}`
          : `Custom Subway Hamper (${draftItemCount} items)`;
        const coverImg = selectedEntries[0]?.image || hamperClassicFallback;

        await addToCart("custom-hamper", {
          qty: effectiveBoxQty,
          variant: `custom_${Date.now().toString(36)}`,
          nameOverride: displayName,
          priceOverride: customPerHamperTotal,
          imageOverride: coverImg,
          packItems,
          moqOverride: 1,
        });
        setCustomHamperTitle("");
      }

      clear();
      setCustomHamperBoxQty(1);
    } finally {
      setAddingCustom(false);
    }
  };

  const handleIncrement = (slug: string, moq: number) => {
    setQuantities((prev) => ({
      ...prev,
      [slug]: (prev[slug] ?? moq) + 1,
    }));
  };

  const handleDecrement = (slug: string, moq: number) => {
    setQuantities((prev) => {
      const current = prev[slug] ?? moq;
      if (current <= moq) return prev;
      return {
        ...prev,
        [slug]: current - 1,
      };
    });
  };

  const handleAddCurated = async (product: CatalogProduct) => {
    const moq = product.moq ?? 1;
    const qty = quantities[product.slug] ?? moq;
    await addToCart(product.slug, { qty, variant: "single" });
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background Ornaments */}
      <div className="absolute top-24 left-1/4 w-80 h-80 bg-primary/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute top-1/2 right-1/4 w-96 h-96 bg-accent/5 rounded-full blur-[120px] pointer-events-none" />

      <Navbar />

      <div className="pt-32 pb-24 section-container relative z-10">
        {/* Back Link */}
        <Link
          to="/"
          className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors mb-8 group"
        >
          <ArrowLeft className="w-4 h-4 mr-2 transform group-hover:-translate-x-1 transition-transform" />
          Back to products
        </Link>

        {/* Page Header */}
        <div className="max-w-3xl mb-12">
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Badge variant="default" className="mb-4 bg-primary text-primary-foreground font-semibold">
              <Sparkles className="w-3.5 h-3.5 mr-1" /> Build Your Own • Subway-Style Hamper
            </Badge>
            <h1 className="font-display text-5xl md:text-6xl lg:text-7xl mb-6">
              Curated &amp; Custom <span className="text-gradient">Hampers</span>
            </h1>
            <p className="text-muted-foreground text-lg leading-relaxed">
              Just like Subway, pick every snack, cookie, stick, sweet, or accessory you want in your hamper!
              Choose your own mix from our entire product range or customize one of our curated gift boxes.
            </p>
          </motion.div>
        </div>

        {/* Promo Banner */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="bg-gradient-to-r from-primary/10 via-accent/5 to-primary/10 border border-primary/20 rounded-3xl p-6 md:p-8 mb-12 flex flex-col md:flex-row items-center justify-between gap-6"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary/20 rounded-2xl text-primary">
              <Gift className="w-8 h-8" />
            </div>
            <div>
              <h3 className="font-display text-xl md:text-2xl text-foreground">Special Offer</h3>
              <p className="text-sm text-muted-foreground mt-0.5">
                Orders above <span className="font-semibold text-foreground">₹1000</span> get{" "}
                <span className="text-primary font-semibold">FREE delivery</span> across Mumbai &amp; Navi Mumbai!
              </p>
            </div>
          </div>
          <Button variant="outline" asChild className="rounded-2xl">
            <Link to="/cart">View Cart Details</Link>
          </Button>
        </motion.div>

        {/* ========================================================= */}
        {/* SUBWAY-STYLE BUILD YOUR OWN HAMPER SECTION                */}
        {/* ========================================================= */}
        <section id="subway-hamper-builder" className="scroll-mt-28 mb-20">
          <div className="bg-card/70 border border-primary/25 rounded-3xl p-5 sm:p-8 shadow-xl">
            {/* Builder Top Header & Mode Switch */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 mb-6 border-b border-border/60">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary mb-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Step-by-Step Hamper Customizer</span>
                </div>
                <h2 className="font-display text-3xl sm:text-4xl text-foreground">
                  {targetCuratedHamper
                    ? `Customize: ${targetCuratedHamper.name}`
                    : "Build Your Own Hamper"}
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {targetCuratedHamper
                    ? `Pick the individual products you want packed inside your ${targetCuratedHamper.name} (₹${effectivePerHamperPrice}/box, MOQ ${targetCuratedHamper.moq ?? 1}).`
                    : "Select any individual products across our entire catalog to create your personalized gift hamper."}
                </p>
              </div>

              {targetCuratedHamper && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setTargetCuratedHamper(null);
                    setCustomHamperBoxQty(1);
                  }}
                  className="rounded-xl gap-2 self-start lg:self-auto"
                >
                  <X className="w-4 h-4" />
                  Switch to Open Custom Hamper
                </Button>
              )}
            </div>

            <div className="grid lg:grid-cols-12 gap-8 items-start">
              {/* LEFT (8 cols): Category Stepper + Individual Product Picker */}
              <div className="lg:col-span-8 space-y-5">
                {/* Step 1: Search & Category Filter Tabs */}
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

                  {/* Category Pills */}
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
                            "px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border",
                            active
                              ? "bg-primary text-primary-foreground border-primary shadow-sm shadow-primary/20"
                              : "bg-background border-border/70 text-muted-foreground hover:text-foreground hover:border-primary/40"
                          )}
                        >
                          {CATEGORY_LABELS[cat] || cat} ({count})
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Individual Products Grid */}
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
                      const maxPerBox = avail === Infinity ? 99 : Math.floor(avail / effectiveBoxQty);
                      const isAtMax = chosenQty >= maxPerBox;

                      return (
                        <motion.div
                          key={p.slug}
                          layout
                          className={cn(
                            "rounded-2xl border p-3.5 flex flex-col justify-between transition-all bg-background",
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
                            <div>
                              <span className="font-display font-extrabold text-sm text-foreground">
                                ₹{mrp}
                              </span>
                              {avail !== Infinity && avail > 0 && avail <= 5 && (
                                <span className="block text-[10px] text-amber-500 font-medium">
                                  Only {avail} left
                                </span>
                              )}
                            </div>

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
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* RIGHT (4 cols): Sticky Live Hamper Tray */}
              <div className="lg:col-span-4 lg:sticky lg:top-28 bg-background border border-border/70 rounded-2xl p-5 space-y-4 shadow-md">
                <div className="flex items-center justify-between border-b border-border/50 pb-3">
                  <div className="flex items-center gap-2">
                    <Package className="w-5 h-5 text-primary" />
                    <h3 className="font-display text-xl font-bold text-foreground">
                      Your Hamper Tray
                    </h3>
                  </div>
                  <Badge variant="secondary" className="font-bold">
                    {draftItemCount} {draftItemCount === 1 ? "item" : "items"}
                  </Badge>
                </div>

                {!targetCuratedHamper && (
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
                )}

                {selectedEntries.length === 0 ? (
                  <div className="py-8 px-3 text-center rounded-xl bg-muted/20 border border-dashed border-border">
                    <Gift className="w-8 h-8 mx-auto text-primary/50 mb-2" />
                    <p className="text-xs font-semibold text-foreground">Your hamper is empty</p>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Click <strong className="text-primary">+ Add</strong> on any puff, cookie, stick, sweet, or bottle on the left to build your hamper!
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
                          <p className="text-xs font-semibold text-foreground truncate">{entry.name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {targetCuratedHamper
                              ? `Included × ${entry.qty}`
                              : `₹${entry.unitPrice} × ${entry.qty} = ₹${entry.lineTotal}`}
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

                {/* Box Quantity & Pricing Summary */}
                <div className="border-t border-border/50 pt-3 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-muted-foreground">
                      Number of Hampers {targetCuratedHamper?.moq ? `(MOQ ${targetCuratedHamper.moq})` : ""}
                    </span>
                    <CartCounter
                      value={effectiveBoxQty}
                      min={targetCuratedHamper?.moq ?? 1}
                      onIncrement={() => setCustomHamperBoxQty((q) => Math.max(effectiveBoxQty + 1, 1))}
                      onDecrement={() =>
                        setCustomHamperBoxQty((q) =>
                          Math.max(targetCuratedHamper?.moq ?? 1, (q || effectiveBoxQty) - 1)
                        )
                      }
                      size="sm"
                    />
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Price per Hamper</span>
                    <span className="font-bold text-foreground">₹{effectivePerHamperPrice.toFixed(0)}</span>
                  </div>

                  <div className="flex items-center justify-between font-display text-xl pt-2 border-t border-border/40">
                    <span>Total</span>
                    <span className="text-gradient font-black">₹{grandCustomTotal.toFixed(0)}</span>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <Button
                    type="button"
                    variant="hero"
                    disabled={selectedEntries.length === 0 || addingCustom}
                    onClick={handleAddBuiltHamperToCart}
                    className="w-full py-5 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-primary/20 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {addingCustom
                      ? "Adding Hamper..."
                      : targetCuratedHamper
                      ? `Add Customized ${targetCuratedHamper.name} — ₹${grandCustomTotal}`
                      : `Add Custom Hamper to Cart — ₹${grandCustomTotal}`}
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

        {/* ========================================================= */}
        {/* CURATED HAMPERS SECTION                                   */}
        {/* ========================================================= */}
        <div className="mb-8">
          <h2 className="font-display text-3xl sm:text-4xl text-foreground">
            Pre-Curated <span className="text-gradient">Gift Boxes</span>
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Order our ready-made festive boxes or customize the items inside them Subway-style.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {hampers.map((product, idx) => {
            const moq = product.moq ?? 1;
            const currentQty = quantities[product.slug] ?? moq;
            const itemPrice = getMRP ? getMRP(product.slug) : product.price;
            const totalPrice = itemPrice * currentQty;
            const displayImage = (getMainImage ? getMainImage(product.slug) : null) || product.image;

            return (
              <motion.div
                key={product.slug}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 * idx }}
                className="group bg-card border border-border/50 hover:border-primary/30 rounded-3xl p-6 flex flex-col justify-between shadow-xl transition-all duration-300 relative overflow-hidden hover:shadow-primary/5"
              >
                <div>
                  <div className="absolute top-4 left-4 z-20">
                    <Badge variant="secondary" className="bg-secondary/90 text-secondary-foreground">
                      MOQ: {moq} units
                    </Badge>
                  </div>

                  <div className="relative h-64 mb-6 rounded-2xl bg-muted/30 overflow-hidden flex items-center justify-center">
                    <img
                      src={displayImage}
                      alt={product.name}
                      className="h-full w-auto object-contain p-4 group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />
                  </div>

                  <div className="mb-4">
                    <span className="text-xs font-semibold text-primary uppercase tracking-wider">
                      {product.tagline}
                    </span>
                    <h3 className="font-display text-2xl mt-1 text-foreground">
                      {product.name}
                    </h3>
                  </div>

                  <p className="text-sm text-muted-foreground leading-relaxed mb-6">
                    Each pack includes selected flavors packaged elegantly. Custom themes and product picks are available!
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between border-t border-border/50 pt-4 mb-6">
                    <div>
                      <span className="text-xs text-muted-foreground block">Price per Hamper</span>
                      <span className="text-lg font-bold text-foreground">₹{itemPrice}</span>
                    </div>

                    {!isSoldOut(product.slug) && (
                      <CartCounter
                        value={currentQty}
                        min={moq}
                        onIncrement={() => handleIncrement(product.slug, moq)}
                        onDecrement={() => handleDecrement(product.slug, moq)}
                        size="sm"
                      />
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    {isSoldOut(product.slug) ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setTargetCuratedHamper(null);
                          document.getElementById("subway-hamper-builder")?.scrollIntoView({ behavior: "smooth" });
                        }}
                        className="w-full py-5 rounded-2xl font-semibold flex items-center justify-center gap-2 border-primary/30 text-primary hover:bg-primary/10"
                      >
                        <SlidersHorizontal className="w-4 h-4" />
                        Build Custom Hamper Instead
                      </Button>
                    ) : (
                      <>
                        <div className="flex justify-between text-xs text-muted-foreground px-1 mb-1">
                          <span>Total Value:</span>
                          <span className="font-semibold text-foreground">₹{totalPrice}</span>
                        </div>
                        <Button
                          onClick={() => handleAddCurated(product)}
                          variant="hero"
                          className="w-full py-5 rounded-2xl font-semibold flex items-center justify-center gap-2 shadow-lg shadow-primary/20"
                        >
                          <ShoppingCart className="w-4 h-4" /> Add Hampers to Cart
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => handleSelectCuratedToCustomize(product)}
                          className="w-full rounded-2xl text-xs font-semibold gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          Customize Products Inside
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      <Footer />
    </div>
  );
}
