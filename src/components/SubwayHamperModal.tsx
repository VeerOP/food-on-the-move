import { useEffect } from "react";
import { X, Plus, Minus, Check, RotateCcw, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  GiftingHamper,
  HamperOptionItem,
  HamperSectionKind,
  HamperSelections,
  getSectionSelectedCount,
} from "@/lib/hampers";

export function VegBadgeIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-[4px] border-[1.5px] border-emerald-600 shrink-0 bg-white dark:bg-zinc-950",
        className
      )}
      aria-label="100% Vegetarian"
    >
      <span className="w-[55%] h-[55%] rounded-full bg-emerald-600" />
    </span>
  );
}

interface SubwayHamperModalProps {
  hamper: GiftingHamper | null;
  isOpen: boolean;
  onClose: () => void;
  flavourOptions: Record<HamperSectionKind, HamperOptionItem[]>;
  selections: HamperSelections;
  onPickSingle: (sectionId: string, optionSlug: string) => void;
  onAdjustMulti: (sectionId: string, optionSlug: string, delta: number, maxTotal: number) => void;
  onClearSection: (sectionId: string) => void;
  onResetDefaults: () => void;
  boxQty: number;
  onBoxQtyChange: (nextQty: number) => void;
  giftNote: string;
  onGiftNoteChange: (note: string) => void;
  offerPrice: number;
  computedMrp: number;
  isComplete: boolean;
  incompleteSectionIds: string[];
  adding: boolean;
  onAddToCart: () => void;
  hamperImage: string;
}

export function SubwayHamperModal({
  hamper,
  isOpen,
  onClose,
  flavourOptions,
  selections,
  onPickSingle,
  onAdjustMulti,
  onClearSection,
  onResetDefaults,
  boxQty,
  onBoxQtyChange,
  giftNote,
  onGiftNoteChange,
  offerPrice,
  computedMrp,
  isComplete,
  incompleteSectionIds,
  adding,
  onAddToCart,
  hamperImage,
}: SubwayHamperModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !hamper) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex flex-col justify-end sm:justify-center items-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Customize ${hamper.name}`}
    >
      {/* Floating circular X close button centered directly above the sheet (Subway/Zomato style) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        className="w-10 h-10 rounded-full bg-zinc-900/90 hover:bg-zinc-800 text-white border border-white/20 flex items-center justify-center shadow-xl mb-3 transition-transform active:scale-95 cursor-pointer shrink-0"
        aria-label="Close customization sheet"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Main Customizer Sheet */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[84vh] rounded-t-3xl sm:rounded-3xl bg-zinc-100 dark:bg-zinc-900 border border-border/70 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Sticky Top Item Header */}
        <div className="bg-card px-4 py-3.5 border-b border-border/60 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-muted/40 border border-border/50 overflow-hidden shrink-0 flex items-center justify-center">
              <img
                src={hamperImage}
                alt={hamper.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <VegBadgeIcon className="w-3.5 h-3.5" />
                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                  #{hamper.number} · {hamper.totalItems} Items
                </span>
              </div>
              <h2 className="font-display font-bold text-base sm:text-lg text-foreground leading-tight truncate">
                {hamper.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground px-2.5 py-1.5 rounded-xl bg-muted/50 hover:bg-muted transition-colors shrink-0 cursor-pointer"
            title="Reset selections to default"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {/* Scrollable Subway Section Cards */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3">
          {hamper.sections.map((section) => {
            const options = flavourOptions[section.kind] || [];
            const activeMap =
              section.mode === "all_fixed" || section.mode === "included"
                ? section.defaultSelections
                : selections[section.id] || {};
            const selectedCount =
              section.mode === "all_fixed" || section.mode === "included"
                ? section.requiredQty
                : getSectionSelectedCount(selections, section.id);
            const isMissing = incompleteSectionIds.includes(section.id);

            return (
              <div
                key={section.id}
                id={`modal-hamper-section-${section.id}`}
                className={cn(
                  "bg-card rounded-2xl p-4 border shadow-xs transition-colors",
                  isMissing
                    ? "border-amber-500 ring-1 ring-amber-500/30"
                    : "border-border/50"
                )}
              >
                {/* Section Header */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <h3 className="font-display font-bold text-[15px] text-foreground leading-snug">
                      {section.title}
                    </h3>
                    <p
                      className={cn(
                        "text-xs mt-0.5 font-medium",
                        isMissing
                          ? "text-amber-600 dark:text-amber-400 font-semibold"
                          : "text-muted-foreground"
                      )}
                    >
                      {section.mode === "pick" && section.requiredQty > 1
                        ? `Required • Select any ${section.requiredQty} options (${selectedCount}/${section.requiredQty} selected)`
                        : section.subtitle}
                    </p>
                  </div>

                  {section.mode === "pick" && section.requiredQty > 1 && selectedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => onClearSection(section.id)}
                      className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline shrink-0 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Option Rows */}
                <div className="space-y-2.5">
                  {options.map((opt) => {
                    const qty = activeMap[opt.slug] || 0;
                    const isSelected = qty > 0;
                    const isSingleRadio = section.mode === "pick" && section.requiredQty === 1;
                    const isMultiStep = section.mode === "pick" && section.requiredQty > 1;
                    const isFixed = section.mode === "all_fixed" || section.mode === "included";

                    return (
                      <div
                        key={opt.slug}
                        onClick={() => {
                          if (isFixed) return;
                          if (isSingleRadio) {
                            onPickSingle(section.id, opt.slug);
                          } else if (isMultiStep && selectedCount < section.requiredQty) {
                            onAdjustMulti(section.id, opt.slug, 1, section.requiredQty);
                          }
                        }}
                        className={cn(
                          "flex items-center justify-between gap-3 py-1.5 rounded-xl px-1.5 -mx-1.5 transition-colors",
                          !isFixed && "cursor-pointer hover:bg-muted/40"
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <VegBadgeIcon className="w-3.5 h-3.5" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground leading-snug truncate">
                              {opt.name}
                            </p>
                            {opt.flavourNote && (
                              <p className="text-[11px] text-muted-foreground truncate">
                                {opt.flavourNote}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Right Control (Radio circle / Multi stepper / Included check) */}
                        <div
                          className="flex items-center gap-2 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isSingleRadio && (
                            <button
                              type="button"
                              onClick={() => onPickSingle(section.id, opt.slug)}
                              aria-label={`Select ${opt.name}`}
                              className={cn(
                                "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors cursor-pointer",
                                isSelected
                                  ? "border-emerald-600"
                                  : "border-emerald-600/60 hover:border-emerald-600"
                              )}
                            >
                              {isSelected && (
                                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                              )}
                            </button>
                          )}

                          {isMultiStep && (
                            <>
                              {qty === 0 ? (
                                <button
                                  type="button"
                                  disabled={selectedCount >= section.requiredQty}
                                  onClick={() =>
                                    onAdjustMulti(section.id, opt.slug, 1, section.requiredQty)
                                  }
                                  aria-label={`Add ${opt.name}`}
                                  className={cn(
                                    "w-5 h-5 rounded-[4px] border-2 flex items-center justify-center transition-colors cursor-pointer",
                                    selectedCount >= section.requiredQty
                                      ? "border-muted-foreground/30 opacity-40 cursor-not-allowed"
                                      : "border-emerald-600 hover:bg-emerald-600/10"
                                  )}
                                />
                              ) : (
                                <div className="flex items-center gap-1 rounded-lg border border-emerald-600/50 bg-emerald-600/10 px-1 py-0.5 text-emerald-700 dark:text-emerald-400">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onAdjustMulti(section.id, opt.slug, -1, section.requiredQty)
                                    }
                                    className="w-5 h-5 flex items-center justify-center rounded hover:bg-emerald-600/20 cursor-pointer"
                                    aria-label="Remove one"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="w-4 text-center text-xs font-bold">{qty}</span>
                                  <button
                                    type="button"
                                    disabled={selectedCount >= section.requiredQty}
                                    onClick={() =>
                                      onAdjustMulti(section.id, opt.slug, 1, section.requiredQty)
                                    }
                                    className="w-5 h-5 flex items-center justify-center rounded hover:bg-emerald-600/20 disabled:opacity-30 cursor-pointer"
                                    aria-label="Add one more"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                            </>
                          )}

                          {isFixed && (
                            <span className="inline-flex items-center gap-1.5">
                              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                Included
                              </span>
                              <span className="w-5 h-5 rounded-[4px] bg-emerald-600 text-white flex items-center justify-center">
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                              </span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Optional Gift Message Card */}
          <div className="bg-card rounded-2xl p-4 border border-border/50 shadow-xs">
            <label className="font-display font-bold text-xs uppercase tracking-wider text-muted-foreground block mb-1.5">
              Gift Message / Note (Optional)
            </label>
            <Input
              placeholder="e.g. Happy Diwali! Enjoy these snacks!"
              value={giftNote}
              onChange={(e) => onGiftNoteChange(e.target.value)}
              className="h-9 text-xs rounded-xl bg-background"
            />
          </div>
        </div>

        {/* Sticky Bottom Quantity + Add Item Bar (exact Subway/Zomato pattern) */}
        <div className="bg-card border-t border-border/60 px-4 py-3 flex items-center gap-3 shrink-0">
          {/* Quantity Box Stepper */}
          <div className="flex items-center justify-between gap-2.5 h-12 px-2.5 rounded-xl border border-emerald-600/50 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 font-bold shrink-0">
            <button
              type="button"
              onClick={() => onBoxQtyChange(Math.max(1, boxQty - 1))}
              disabled={boxQty <= 1}
              className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-emerald-600/15 disabled:opacity-40 cursor-pointer"
              aria-label="Decrease hamper quantity"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="min-w-[18px] text-center text-sm font-black text-foreground">
              {boxQty}
            </span>
            <button
              type="button"
              onClick={() => onBoxQtyChange(boxQty + 1)}
              className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-emerald-600/15 cursor-pointer"
              aria-label="Increase hamper quantity"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Primary Add Item Button with MRP strikethrough + Offer Price */}
          <button
            type="button"
            disabled={adding}
            onClick={onAddToCart}
            className={cn(
              "flex-1 h-12 rounded-xl font-bold text-sm sm:text-base shadow-md flex items-center justify-center gap-1.5 px-4 transition-colors cursor-pointer",
              isComplete
                ? "bg-emerald-700 hover:bg-emerald-600 text-white"
                : "bg-emerald-700/80 hover:bg-emerald-700 text-white"
            )}
          >
            {adding ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Adding...</span>
              </>
            ) : (
              <>
                <span>Add item -</span>
                {computedMrp > offerPrice && (
                  <span className="line-through opacity-75 font-normal text-xs sm:text-sm">
                    ₹{(computedMrp * boxQty).toFixed(0)}
                  </span>
                )}
                <span>₹{(offerPrice * boxQty).toFixed(0)}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
