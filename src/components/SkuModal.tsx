import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  UploadCloud,
  Plus,
  Trash2,
  Star,
  RefreshCw,
  Image as ImageIcon,
  CheckCircle2,
  Package,
  Layers,
  FileText,
  Utensils,
  Sparkles,
  Link as LinkIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Product, ProductNutritionFact } from "@/lib/products";
import { uploadProductImage } from "@/lib/inventory";
import { ProductCategory } from "@/lib/catalog";

interface SkuModalProps {
  isOpen: boolean;
  onClose: () => void;
  product?: Product | null; // If provided, edit mode; otherwise, create mode
  onSave: (data: Partial<Product>, isEdit: boolean) => Promise<boolean>;
}

const CATEGORY_OPTIONS: { value: ProductCategory; label: string }[] = [
  { value: "puffs", label: "Roasted Puffs" },
  { value: "cookies", label: "Cookies" },
  { value: "sticks", label: "Crunchy Sticks" },
  { value: "sweets", label: "Sweets & Baklava" },
  { value: "accessories", label: "Accessories" },
  { value: "hampers", label: "Gift Hampers" },
];

const DEFAULT_NUTRITION: ProductNutritionFact[] = [
  { nutrient: "Energy", per100g: "430 Kcal", dailyValue: "21.5%" },
  { nutrient: "Protein", per100g: "7.5 g", dailyValue: "-" },
  { nutrient: "Carbohydrates", per100g: "74.0 g", dailyValue: "-" },
  { nutrient: "Fat", per100g: "11.0 g", dailyValue: "16.4%" },
  { nutrient: "Sodium", per100g: "680 mg", dailyValue: "34.0%" },
];

export function SkuModal({ isOpen, onClose, product, onSave }: SkuModalProps) {
  const isEdit = Boolean(product && product.slug);
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<"basic" | "images" | "details" | "nutrition">("basic");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form Fields
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<ProductCategory>("puffs");
  const [price, setPrice] = useState("60");
  const [initialStock, setInitialStock] = useState("50");
  const [moq, setMoq] = useState("1");
  const [isHamper, setIsHamper] = useState(false);
  const [netWeight, setNetWeight] = useState("70g Pack");
  const [shelfLife, setShelfLife] = useState("6 Months");
  const [isActive, setIsActive] = useState(true);

  // Images state
  const [images, setImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Ingredients and features
  const [mainIngredientsText, setMainIngredientsText] = useState("");
  const [fullIngredients, setFullIngredients] = useState("");
  const [featuresText, setFeaturesText] = useState("");
  const [benefitsText, setBenefitsText] = useState("");

  // Nutrition Facts
  const [nutritionFacts, setNutritionFacts] = useState<ProductNutritionFact[]>(DEFAULT_NUTRITION);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Populate form on edit or reset on create
  useEffect(() => {
    if (product) {
      setName(product.name || "");
      setSlug(product.slug || "");
      setSlugManuallyEdited(true);
      setTagline(product.tagline || "");
      setDescription(product.description || "");
      setCategory((product.category as ProductCategory) || "puffs");
      setPrice(String(product.price ?? 60));
      setInitialStock(String(product.initial_stock ?? product.available_stock ?? 50));
      setMoq(String(product.moq ?? 1));
      setIsHamper(Boolean(product.is_hamper));
      setNetWeight(product.net_weight || "70g Pack");
      setShelfLife(product.shelf_life || "6 Months");
      setIsActive(product.is_active !== false);

      const existingImages = product.images && product.images.length > 0
        ? product.images
        : product.image
        ? [product.image]
        : [];
      setImages(existingImages);

      setMainIngredientsText((product.main_ingredients || []).join(", "));
      setFullIngredients(product.full_ingredients || "");
      setFeaturesText((product.features || []).join(", "));
      setBenefitsText((product.benefits || []).join(", "));
      setNutritionFacts(
        product.nutrition_facts && product.nutrition_facts.length > 0
          ? product.nutrition_facts
          : DEFAULT_NUTRITION
      );
    } else {
      // Create defaults
      setName("");
      setSlug("");
      setSlugManuallyEdited(false);
      setTagline("");
      setDescription("");
      setCategory("puffs");
      setPrice("60");
      setInitialStock("50");
      setMoq("1");
      setIsHamper(false);
      setNetWeight("70g Pack");
      setShelfLife("6 Months");
      setIsActive(true);
      setImages([]);
      setMainIngredientsText("Corn Grits, Rice Grits, Rice Bran Oil, Spices");
      setFullIngredients("High grade corn grits, rice grits, edible vegetable oil (rice bran), natural spices and condiments.");
      setFeaturesText("Non-Fried, 100% Vegetarian, Zero Trans Fat, Premium Quality");
      setBenefitsText("Guilt-free snacking, Non-fried, Perfect for on-the-go");
      setNutritionFacts(DEFAULT_NUTRITION);
    }
    setActiveTab("basic");
  }, [product, isOpen]);

  // Auto-generate slug from name in create mode
  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugManuallyEdited && !isEdit) {
      const generated = val
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-");
      setSlug(generated);
    }
  };

  // Image upload handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const targetSlug = slug.trim() || "new-product";
    setIsUploading(true);

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file.type.startsWith("image/")) {
          toast.error(`${file.name} is not an image file`);
          continue;
        }
        if (file.size > 8 * 1024 * 1024) {
          toast.error(`${file.name} exceeds 8MB limit`);
          continue;
        }

        const res = await uploadProductImage(targetSlug, file);
        if (res.success && res.url) {
          setImages((prev) => [...prev, res.url!]);
          toast.success(`Uploaded ${file.name}`);
        } else {
          toast.error(res.error || `Failed to upload ${file.name}`);
        }
      }
    } catch (err: any) {
      toast.error(err?.message || "Error uploading images");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  // Add image by URL
  const handleAddImageUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://") && !trimmed.startsWith("/")) {
      toast.error("Please enter a valid URL starting with http:// or https://");
      return;
    }
    setImages((prev) => [...prev, trimmed]);
    setUrlInput("");
    toast.success("Image added to gallery");
  };

  // Make image primary
  const handleSetPrimary = (index: number) => {
    if (index === 0) return;
    setImages((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      return [item, ...copy];
    });
    toast.success("Primary display image updated");
  };

  // Remove image
  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  // Nutrition Facts helpers
  const handleNutritionChange = (idx: number, field: keyof ProductNutritionFact, value: string) => {
    setNutritionFacts((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: value };
      return copy;
    });
  };

  const handleAddNutritionRow = () => {
    setNutritionFacts((prev) => [...prev, { nutrient: "Nutrient", per100g: "0 g", dailyValue: "-" }]);
  };

  const handleRemoveNutritionRow = (idx: number) => {
    setNutritionFacts((prev) => prev.filter((_, i) => i !== idx));
  };

  // Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanName = name.trim();
    const cleanSlug = slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-");
    const numPrice = Number(price);
    const numStock = Number(initialStock);
    const numMoq = Number(moq) || 1;

    if (!cleanName) {
      toast.error("Product name is required");
      setActiveTab("basic");
      return;
    }

    if (!cleanSlug) {
      toast.error("Product slug is required");
      setActiveTab("basic");
      return;
    }

    if (isNaN(numPrice) || numPrice < 0) {
      toast.error("Please enter a valid price (₹)");
      setActiveTab("basic");
      return;
    }

    if (isNaN(numStock) || numStock < 0) {
      toast.error("Please enter valid initial stock");
      setActiveTab("basic");
      return;
    }

    // Parse comma-separated strings
    const mainIngredients = mainIngredientsText
      .split(/[,;\n]/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const features = featuresText
      .split(/[,;\n]/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const benefits = benefitsText
      .split(/[,;\n]/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const payload: Partial<Product> = {
      slug: cleanSlug,
      name: cleanName,
      tagline: tagline.trim(),
      description: description.trim(),
      category,
      price: numPrice,
      initial_stock: numStock,
      available_stock: isEdit && product ? Math.max(0, numStock - (product.sold_stock || 0)) : numStock,
      moq: numMoq,
      is_hamper: isHamper,
      is_active: isActive,
      net_weight: netWeight.trim(),
      shelf_life: shelfLife.trim(),
      image: images[0] || "",
      images: images,
      main_ingredients: mainIngredients,
      full_ingredients: fullIngredients.trim(),
      features,
      benefits,
      nutrition_facts: nutritionFacts.filter((n) => n.nutrient.trim().length > 0),
    };

    setIsSubmitting(true);
    try {
      const ok = await onSave(payload, isEdit);
      if (ok) {
        onClose();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!mounted || !isOpen) return null;

  return createPortal(
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/70 backdrop-blur-md"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 16 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-3xl bg-card border border-border/70 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden my-6 z-10 flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 sm:p-5 border-b border-border/60 bg-muted/20 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display font-bold text-lg sm:text-xl text-foreground">
                    {isEdit ? "Edit SKU Details" : "Add New SKU"}
                  </h2>
                  <Badge variant="outline" className="text-xs uppercase font-mono">
                    {isEdit ? "Update Mode" : "New Product"}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {isEdit
                    ? `Updating "${product?.name}" — changes persist to Supabase & catalog live`
                    : "Create a new product SKU with pricing, stock, images & ingredients"}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl hover:bg-muted/80 text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex border-b border-border/60 bg-background/50 px-4 sm:px-6 gap-2 sm:gap-4 shrink-0 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab("basic")}
              className={`py-3 px-2 sm:px-3 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "basic"
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>1. Basic & Pricing</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("images")}
              className={`py-3 px-2 sm:px-3 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "images"
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              <span>2. Pictures ({images.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("details")}
              className={`py-3 px-2 sm:px-3 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "details"
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>3. Ingredients & Story</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("nutrition")}
              className={`py-3 px-2 sm:px-3 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "nutrition"
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Utensils className="w-4 h-4" />
              <span>4. Nutrition Facts</span>
            </button>
          </div>

          {/* Form Content */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            {/* TAB 1: BASIC & PRICING */}
            {activeTab === "basic" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Name */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                      Product Name <span className="text-destructive">*</span>
                    </label>
                    <Input
                      value={name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder="e.g. Roasted Corn Puffs"
                      className="bg-background rounded-xl"
                      required
                    />
                  </div>

                  {/* Slug */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>Slug / URL Identifier <span className="text-destructive">*</span></span>
                      {!isEdit && (
                        <span className="text-[10px] text-muted-foreground font-normal">Auto-generated</span>
                      )}
                    </label>
                    <Input
                      value={slug}
                      onChange={(e) => {
                        setSlug(e.target.value);
                        setSlugManuallyEdited(true);
                      }}
                      disabled={isEdit}
                      placeholder="e.g. roasted-corn-puffs"
                      className="bg-background rounded-xl font-mono text-xs"
                      required
                    />
                    {isEdit && (
                      <p className="text-[10px] text-muted-foreground">
                        Slug is locked in edit mode to preserve URL and order integrity.
                      </p>
                    )}
                  </div>
                </div>

                {/* Tagline */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Tagline / Subheading</label>
                  <Input
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="e.g. Tomato & Cheese Roasted Crunchies"
                    className="bg-background rounded-xl"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Category */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Category</label>
                    <Select
                      value={category}
                      onValueChange={(v) => {
                        const cat = v as ProductCategory;
                        setCategory(cat);
                        if (cat === "hampers") {
                          setIsHamper(true);
                        }
                      }}
                    >
                      <SelectTrigger className="bg-background rounded-xl">
                        <SelectValue placeholder="Category" />
                      </SelectTrigger>
                      <SelectContent className="bg-card border-border">
                        {CATEGORY_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Price */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                      MRP / Selling Price (₹) <span className="text-destructive">*</span>
                    </label>
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="60"
                      className="bg-background rounded-xl font-mono"
                      required
                    />
                  </div>

                  {/* Stock */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                      Initial Batch Stock <span className="text-destructive">*</span>
                    </label>
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      value={initialStock}
                      onChange={(e) => setInitialStock(e.target.value)}
                      placeholder="50"
                      className="bg-background rounded-xl font-mono"
                      required
                    />
                    {isEdit && product && (
                      <p className="text-[10px] text-muted-foreground">
                        Sold: {product.sold_stock || 0} · Available:{" "}
                        <span className="font-semibold text-foreground">
                          {Math.max(0, (Number(initialStock) || 0) - (product.sold_stock || 0))}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* MOQ */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Minimum Order Qty (MOQ)</label>
                    <Input
                      type="number"
                      min="1"
                      step="1"
                      value={moq}
                      onChange={(e) => setMoq(e.target.value)}
                      placeholder="1"
                      className="bg-background rounded-xl font-mono"
                    />
                  </div>

                  {/* Net Weight */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Pack Weight / Size</label>
                    <Input
                      value={netWeight}
                      onChange={(e) => setNetWeight(e.target.value)}
                      placeholder="e.g. 70g Pack or 150g Box"
                      className="bg-background rounded-xl"
                    />
                  </div>

                  {/* Shelf Life */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Shelf Life</label>
                    <Input
                      value={shelfLife}
                      onChange={(e) => setShelfLife(e.target.value)}
                      placeholder="e.g. 6 Months"
                      className="bg-background rounded-xl"
                    />
                  </div>
                </div>

                {/* Toggles */}
                <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl border border-border/70 bg-card flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-foreground">Gift Hamper</p>
                      <p className="text-[11px] text-muted-foreground">List under Hampers tab with custom packaging</p>
                    </div>
                    <Switch checked={isHamper} onCheckedChange={setIsHamper} />
                  </div>

                  <div className="p-3.5 rounded-xl border border-border/70 bg-card flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-foreground">Active for Purchase</p>
                      <p className="text-[11px] text-muted-foreground">Visible to visitors on store catalog</p>
                    </div>
                    <Switch checked={isActive} onCheckedChange={setIsActive} />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: PICTURES */}
            {activeTab === "images" && (
              <div className="space-y-5">
                {/* Upload action card */}
                <div className="border-2 border-dashed border-border/80 rounded-2xl p-6 text-center hover:border-primary/50 transition-colors bg-muted/10">
                  <UploadCloud className="w-10 h-10 mx-auto mb-2 text-primary opacity-80" />
                  <p className="font-semibold text-foreground text-sm">Upload Product Pictures</p>
                  <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
                    Upload PNG, JPG, or WEBP photos (up to 8MB). Pictures are uploaded directly to Supabase Storage and served globally.
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="mt-3 rounded-xl gap-2 font-semibold cursor-pointer"
                  >
                    {isUploading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Uploading to Supabase…</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Select Images from Computer</span>
                      </>
                    )}
                  </Button>
                </div>

                {/* Or paste URL */}
                <div className="flex gap-2 items-center">
                  <div className="relative flex-1">
                    <LinkIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="Or paste external image URL (https://...)"
                      className="pl-9 bg-background rounded-xl text-xs"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddImageUrl();
                        }
                      }}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddImageUrl}
                    className="rounded-xl text-xs shrink-0 cursor-pointer"
                  >
                    Add URL
                  </Button>
                </div>

                {/* Gallery List */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">
                      Gallery Images ({images.length})
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      The first picture will be the primary cover image.
                    </span>
                  </div>

                  {images.length === 0 ? (
                    <div className="p-8 rounded-2xl border border-border/50 text-center text-muted-foreground bg-muted/5">
                      <ImageIcon className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="text-xs">No images added yet. Upload at least 1 image for the product.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {images.map((imgUrl, idx) => (
                        <div
                          key={idx}
                          className="group relative rounded-xl overflow-hidden border border-border/70 bg-card aspect-square flex flex-col justify-between p-2 shadow-xs"
                        >
                          <img
                            src={imgUrl}
                            alt={`Preview ${idx + 1}`}
                            className="absolute inset-0 w-full h-full object-cover"
                          />

                          <div className="relative z-10 flex items-center justify-between">
                            {idx === 0 ? (
                              <Badge className="bg-primary text-primary-foreground text-[10px] gap-1 shadow-sm">
                                <Star className="w-2.5 h-2.5 fill-current" /> Cover
                              </Badge>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSetPrimary(idx)}
                                className="text-[10px] bg-background/90 hover:bg-background text-foreground px-2 py-0.5 rounded-md font-semibold backdrop-blur-xs transition-colors shadow-xs"
                                title="Make this image the primary cover"
                              >
                                Set Cover
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleRemoveImage(idx)}
                              className="w-6 h-6 rounded-md bg-destructive/90 text-white hover:bg-destructive flex items-center justify-center transition-colors shadow-xs"
                              title="Remove image"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: INGREDIENTS & STORY */}
            {activeTab === "details" && (
              <div className="space-y-4">
                {/* Description */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-primary" /> Product Story & Description
                  </label>
                  <Textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Rich description displayed on product detail page..."
                    className="bg-background rounded-xl text-xs sm:text-sm"
                  />
                </div>

                {/* Main Ingredients */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Main Ingredients (comma-separated tags)
                  </label>
                  <Input
                    value={mainIngredientsText}
                    onChange={(e) => setMainIngredientsText(e.target.value)}
                    placeholder="e.g. Corn Grits, Rice Grits, Rice Bran Oil, Cheese Powder, Spices"
                    className="bg-background rounded-xl text-xs sm:text-sm"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Displayed as high-impact highlight chips on the product page.
                  </p>
                </div>

                {/* Full Ingredients */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Full Regulatory Ingredients Declaration
                  </label>
                  <Textarea
                    rows={3}
                    value={fullIngredients}
                    onChange={(e) => setFullIngredients(e.target.value)}
                    placeholder="Complete list of ingredients, edible oils, seasoning, INS numbers, allergen warnings..."
                    className="bg-background rounded-xl text-xs"
                  />
                </div>

                {/* Features & Highlights */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Key Features / Badges (comma-separated)
                  </label>
                  <Input
                    value={featuresText}
                    onChange={(e) => setFeaturesText(e.target.value)}
                    placeholder="e.g. Non-Fried, 100% Vegetarian, Zero Trans Fat, Premium Quality"
                    className="bg-background rounded-xl text-xs sm:text-sm"
                  />
                </div>

                {/* Benefits */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Health Benefits (comma-separated)
                  </label>
                  <Input
                    value={benefitsText}
                    onChange={(e) => setBenefitsText(e.target.value)}
                    placeholder="e.g. Guilt-free snacking, Non-fried, Perfect for on-the-go"
                    className="bg-background rounded-xl text-xs sm:text-sm"
                  />
                </div>
              </div>
            )}

            {/* TAB 4: NUTRITION FACTS */}
            {activeTab === "nutrition" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-semibold text-foreground">Nutrition Information per 100g</h3>
                    <p className="text-[11px] text-muted-foreground">
                      Rendered in the official Nutrition Facts table on the product page.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleAddNutritionRow}
                    className="rounded-xl text-xs gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Row
                  </Button>
                </div>

                <div className="space-y-2 border border-border/70 rounded-2xl p-3 bg-muted/10">
                  <div className="grid grid-cols-12 gap-2 text-[11px] font-semibold text-muted-foreground px-2">
                    <span className="col-span-5">Nutrient</span>
                    <span className="col-span-4">Per 100g</span>
                    <span className="col-span-2">% Daily Value</span>
                    <span className="col-span-1 text-center">Del</span>
                  </div>

                  {nutritionFacts.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <Input
                        value={row.nutrient}
                        onChange={(e) => handleNutritionChange(idx, "nutrient", e.target.value)}
                        placeholder="Nutrient"
                        className="col-span-5 bg-background rounded-lg h-8 text-xs"
                      />
                      <Input
                        value={row.per100g}
                        onChange={(e) => handleNutritionChange(idx, "per100g", e.target.value)}
                        placeholder="e.g. 439 Kcal"
                        className="col-span-4 bg-background rounded-lg h-8 text-xs font-mono"
                      />
                      <Input
                        value={row.dailyValue || ""}
                        onChange={(e) => handleNutritionChange(idx, "dailyValue", e.target.value)}
                        placeholder="e.g. 22%"
                        className="col-span-2 bg-background rounded-lg h-8 text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveNutritionRow(idx)}
                        className="col-span-1 h-8 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 flex items-center justify-center transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>

          {/* Footer Controls */}
          <div className="flex items-center justify-between p-4 sm:p-5 border-t border-border/60 bg-muted/20 shrink-0">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl text-xs sm:text-sm cursor-pointer"
            >
              Cancel
            </Button>

            <div className="flex items-center gap-2">
              {activeTab !== "nutrition" && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (activeTab === "basic") setActiveTab("images");
                    else if (activeTab === "images") setActiveTab("details");
                    else if (activeTab === "details") setActiveTab("nutrition");
                  }}
                  className="rounded-xl text-xs sm:text-sm cursor-pointer"
                >
                  Next Section →
                </Button>
              )}

              <Button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="rounded-xl font-bold gap-2 text-xs sm:text-sm cursor-pointer shadow-md shadow-primary/20"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Saving SKU…</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isEdit ? "Save Changes" : "Create SKU"}</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>,
    document.body
  );
}
