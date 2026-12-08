import React, { useState, useMemo, memo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Star, ShoppingCart, Tag, Gift } from "lucide-react";
import { CatalogProduct, CATALOG } from "@/lib/catalog";
import { useInventory } from "@/lib/inventory";
import { useCart } from "@/hooks/use-cart";
import { CartCounter } from "@/components/CartCounter";
import { Button } from "@/components/ui/button";
import { useProductStats } from "@/lib/reviews";
import { useHamperDraft } from "@/lib/hamperDraft";
import { parseWeightToGrams, weightVariantKey, getUnitRates } from "@/lib/weights";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ProductCardSnackibleProps {
  product: CatalogProduct;
  isBestseller?: boolean;
  badgeText?: string;
}

export const ProductCardSnackible = memo(function ProductCardSnackible({
  product,
  isBestseller = true,
  badgeText = "BESTSELLER",
}: ProductCardSnackibleProps) {
  const navigate = useNavigate();
  const { addToCart, getItemQuantity } = useCart();
  const { isSoldOut, getMRP, getMainImage } = useInventory();
  const { draft: hamperDraft, addItem: addToHamperDraft } = useHamperDraft();
  const [isAdding, setIsAdding] = useState(false);
  const stats = useProductStats(product.slug);

  const weightVariants = useMemo(
    () => product.weightVariants || CATALOG[product.slug]?.weightVariants || [],
    [product.weightVariants, product.slug]
  );
  const defaultGrams = useMemo(() => {
    if (weightVariants.length === 0) return null;
    const targetGrams = parseWeightToGrams(product.netWeight || CATALOG[product.slug]?.netWeight);
    const match = targetGrams ? weightVariants.find((w) => w.grams === targetGrams) : null;
    return match ? match.grams : weightVariants[0].grams;
  }, [weightVariants, product.netWeight, product.slug]);

  const [selectedGrams, setSelectedGrams] = useState<number | null>(defaultGrams);
  const activeWeightVariant = useMemo(() => {
    if (weightVariants.length === 0) return null;
    return weightVariants.find((w) => w.grams === selectedGrams) || weightVariants[0];
  }, [weightVariants, selectedGrams]);

  const soldOut = isSoldOut(product.slug);
  const basePrice = getMRP ? getMRP(product.slug) : product.price;
  const currentPrice = activeWeightVariant ? activeWeightVariant.price : basePrice;
  const activeVariantKey = activeWeightVariant
    ? weightVariantKey(activeWeightVariant.grams)
    : "single";
  const unitRates = useMemo(
    () =>
      activeWeightVariant
        ? getUnitRates(weightVariants, basePrice, product.netWeight)
        : null,
    [activeWeightVariant, weightVariants, basePrice, product.netWeight]
  );

  const currentQtyInCart = getItemQuantity(product.slug, activeVariantKey);
  const displayImage = (getMainImage ? getMainImage(product.slug) : null) || product.image;
  const isHamperItem = Boolean(product.isHamper || product.category === "hampers");
  const qtyInHamper = hamperDraft[product.slug] || 0;

  const handleAddToHamper = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (soldOut || isHamperItem) return;
    addToHamperDraft(product.slug, 1);
    toast.success(`Added "${product.name}" to your Custom Hamper!`, {
      action: {
        label: "View Hamper",
        onClick: () => navigate("/hampers"),
      },
    });
  };

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (soldOut || isAdding) return;

    setIsAdding(true);
    try {
      await addToCart(product.slug, {
        qty: 1,
        variant: activeVariantKey,
        ...(activeWeightVariant ? { priceOverride: activeWeightVariant.price } : {}),
      });
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div
      className="group relative bg-card border border-border/70 rounded-2xl sm:rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-shadow duration-200 flex flex-col justify-between"
    >
      {/* Clickable Card Link for details */}
      <Link to={isHamperItem ? `/hampers?hamper=${product.slug}` : `/product/${product.slug}`} className="block flex-1 flex flex-col">
        {/* Top Image Container */}
        <div className="relative aspect-square sm:aspect-[4/3] p-4 sm:p-5 bg-gradient-to-b from-primary/5 via-amber-500/5 to-transparent flex items-center justify-center overflow-hidden border-b border-border/40">
          {/* Top Left Bestseller Ribbon Badge */}
          {isBestseller && !soldOut && (
            <div className="absolute top-0 left-0 z-10 bg-gradient-to-r from-amber-400 to-amber-500 text-amber-950 font-black text-[9px] sm:text-[11px] uppercase tracking-wider px-2 sm:px-2.5 py-1 rounded-br-xl shadow-md flex items-center gap-1">
              <Tag className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-amber-950" />
              <span>{badgeText}</span>
            </div>
          )}

          {/* Product Image */}
          <img
            src={displayImage}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-contain drop-shadow-md group-hover:scale-108 transition-transform duration-500 ease-out"
          />
        </div>

        {/* Card Body */}
        <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between">
          <div>
            {/* Product Title */}
            <h3 className="font-display text-xs sm:text-sm font-extrabold text-foreground uppercase tracking-tight line-clamp-2 leading-snug group-hover:text-primary transition-colors text-left">
              {product.name}
            </h3>

            {/* Standout Organic Rating Row - Clicking jumps directly to reviews */}
            <div 
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                navigate(`/product/${product.slug}#product-reviews`);
              }}
              title="Click to view customer reviews"
              className="inline-flex items-center gap-1.5 mt-1.5 mb-2.5 min-h-[22px] px-2.5 py-0.5 rounded-full bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 hover:border-amber-500/50 transition-all cursor-pointer group/rating shadow-xs active:scale-95"
            >
              {stats.count > 0 ? (
                <>
                  <div className="flex items-center text-amber-400">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3 h-3 sm:w-3.5 sm:h-3.5 transition-transform group-hover/rating:scale-110 ${
                          s <= Math.round(stats.average)
                            ? "fill-amber-400 text-amber-400 drop-shadow-[0_1px_2px_rgba(251,191,36,0.4)]"
                            : "fill-muted text-muted/50"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] sm:text-xs font-black text-foreground">
                    {stats.average.toFixed(1)}
                  </span>
                  <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground group-hover/rating:text-primary transition-colors">
                    ({stats.count})
                  </span>
                </>
              ) : (
                <span className="text-[10px] sm:text-xs font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1 group-hover/rating:underline">
                  <Star className="w-3 h-3 fill-amber-400/50 text-amber-400" /> Rate product
                </span>
              )}
            </div>
          </div>

          {/* Weight Selector (if product uses kg / g variants) */}
          {weightVariants.length > 0 && activeWeightVariant && (
            <div
              className="flex flex-wrap items-center gap-1 mt-1 mb-2"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
            >
              {weightVariants.map((wv) => {
                const isSelected = wv.grams === activeWeightVariant.grams;
                return (
                  <button
                    key={wv.grams}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setSelectedGrams(wv.grams);
                    }}
                    className={cn(
                      "px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors cursor-pointer",
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background border-border/70 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {wv.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Price Row */}
          <div className="mt-1 mb-3 flex items-baseline justify-between gap-2 flex-wrap">
            <span className="text-base sm:text-lg font-extrabold text-foreground font-display">
              ₹ {currentPrice}
              {activeWeightVariant && (
                <span className="text-[11px] font-semibold text-muted-foreground ml-1">
                  / {activeWeightVariant.label}
                </span>
              )}
            </span>
            {unitRates && unitRates.perGram > 0 && (
              <span className="text-[10px] font-medium text-muted-foreground">
                ₹{unitRates.perGram.toFixed(2)}/g
              </span>
            )}
          </div>
        </div>
      </Link>

      {/* Bottom Action: ADD TO CART or Yellow CartCounter Stepper */}
      <div className="p-3 sm:p-4 pt-0 space-y-2">
        {isHamperItem ? (
          <Button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              navigate(`/hampers?hamper=${product.slug}`);
            }}
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-extrabold rounded-xl py-2.5 sm:py-3 shadow-md shadow-primary/20 flex items-center justify-center gap-1.5 uppercase tracking-wider cursor-pointer"
          >
            <Gift className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            Customize &amp; Add
          </Button>
        ) : soldOut ? (
          <Button
            disabled
            className="w-full bg-muted text-muted-foreground text-xs font-bold rounded-xl py-2.5 sm:py-3 cursor-not-allowed border border-border/50 uppercase tracking-wider"
          >
            Sold Out
          </Button>
        ) : currentQtyInCart > 0 ? (
          <div className="w-full flex items-center justify-center">
            <CartCounter
              slug={product.slug}
              variant={activeVariantKey}
              size="md"
              className="w-full justify-between h-9 sm:h-10"
            />
          </div>
        ) : (
          <Button
            disabled={isAdding}
            onClick={handleAddToCart}
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-extrabold rounded-xl py-2.5 sm:py-3 shadow-md shadow-primary/20 hover:shadow-primary/30 flex items-center justify-center gap-1.5 uppercase tracking-wider transition-all duration-200 active:scale-98 cursor-pointer"
          >
            <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            {isAdding ? "Adding..." : "ADD TO CART"}
          </Button>
        )}

        {!soldOut && !isHamperItem && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddToHamper}
            className="w-full h-8 rounded-xl text-[11px] font-semibold border-primary/30 text-primary hover:bg-primary/10 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Gift className="w-3 h-3" />
            {qtyInHamper > 0 ? `In Hamper (×${qtyInHamper}) · +1` : "+ Add to Hamper"}
          </Button>
        )}
      </div>
    </div>
  );
});
