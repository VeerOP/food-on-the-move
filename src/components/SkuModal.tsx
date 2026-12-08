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
  Camera,
  ScanLine,
  Eye,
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
import { extractNutritionFromImage } from "@/lib/nutritionOcr";
import {
  WeightVariant,
  buildWeightVariantsFromRate,
  formatWeightLabel,
  getUnitRates,
  parseWeightToGrams,
} from "@/lib/weights";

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
  { value: "nuts", label: "Daily Crunch (Nuts)" },
  { value: "shots", label: "After-Dinner Shots" },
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

  // Weight-based (kg / g) pricing state
  const [useWeightPricing, setUseWeightPricing] = useState(false);
  const [weightVariants, setWeightVariants] = useState<WeightVariant[]>([]);
  const [ratePerKgInput, setRatePerKgInput] = useState("1600");
  const [ratePer100gInput, setRatePer100gInput] = useState("160");
  const [customWtAmount, setCustomWtAmount] = useState("250");
  const [customWtUnit, setCustomWtUnit] = useState<"g" | "kg">("g");
  const [customWtPrice, setCustomWtPrice] = useState("");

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
  const [isScanningNutrition, setIsScanningNutrition] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStatusLabel, setScanStatusLabel] = useState("");
  const [scanPreviewUrl, setScanPreviewUrl] = useState<string | null>(null);
  const [scanRawText, setScanRawText] = useState<string>("");
  const [showRawScanText, setShowRawScanText] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [mergeScanMode, setMergeScanMode] = useState(false);
  const nutritionFileInputRef = useRef<HTMLInputElement>(null);
  const nutritionCameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  };

  useEffect(() => {
    if (!isOpen || activeTab !== "nutrition") {
      stopCameraStream();
    }
  }, [isOpen, activeTab]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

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

      const hasWeights = Array.isArray(product.weight_variants) && product.weight_variants.length > 0;
      setUseWeightPricing(hasWeights);
      if (hasWeights && product.weight_variants) {
        const sorted = [...product.weight_variants].sort((a, b) => a.grams - b.grams);
        setWeightVariants(sorted);
        const rates = getUnitRates(sorted, product.price, product.net_weight);
        setRatePerKgInput(String(rates.perKg || 1600));
        setRatePer100gInput(String(Math.round((rates.perKg || 1600) / 10)));
      } else {
        setWeightVariants([]);
        const baseGrams = parseWeightToGrams(product.net_weight) || 200;
        const perKg = product.price > 0 ? Math.round((product.price / baseGrams) * 1000) : 1600;
        setRatePerKgInput(String(perKg));
        setRatePer100gInput(String(Math.round(perKg / 10)));
      }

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
      setUseWeightPricing(false);
      setWeightVariants([]);
      setRatePerKgInput("1600");
      setRatePer100gInput("160");
      setImages([]);
      setMainIngredientsText("Corn Grits, Rice Grits, Rice Bran Oil, Spices");
      setFullIngredients("High grade corn grits, rice grits, edible vegetable oil (rice bran), natural spices and condiments.");
      setFeaturesText("Non-Fried, 100% Vegetarian, Zero Trans Fat, Premium Quality");
      setBenefitsText("Guilt-free snacking, Non-fried, Perfect for on-the-go");
      setNutritionFacts(DEFAULT_NUTRITION);
    }
    setActiveTab("basic");
    setScanPreviewUrl(null);
    setScanRawText("");
    setShowRawScanText(false);
    setScanProgress(0);
    setScanStatusLabel("");
    stopCameraStream();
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

  const processNutritionImage = async (blob: Blob) => {
    setIsScanningNutrition(true);
    setScanProgress(5);
    setScanStatusLabel("Preparing image...");
    setScanRawText("");

    try {
      const previewUrl = URL.createObjectURL(blob);
      setScanPreviewUrl((prev) => {
        if (prev && prev.startsWith("blob:")) URL.revokeObjectURL(prev);
        return previewUrl;
      });

      const result = await extractNutritionFromImage(blob, (pct, label) => {
        setScanProgress(pct);
        setScanStatusLabel(label);
      });

      setScanRawText(result.rawText);

      if (result.facts.length === 0) {
        toast.warning(
          "Could not detect clear nutrient rows. Try a closer, well-lit photo of the Nutrition Facts box."
        );
        setShowRawScanText(true);
        return;
      }

      setNutritionFacts((prev) => {
        if (!mergeScanMode) {
          return result.facts;
        }
        const map = new Map<string, ProductNutritionFact>();
        prev.forEach((row) => {
          if (row.nutrient.trim()) {
            map.set(row.nutrient.trim().toLowerCase(), row);
          }
        });
        result.facts.forEach((scanned) => {
          map.set(scanned.nutrient.trim().toLowerCase(), scanned);
        });
        return Array.from(map.values());
      });

      toast.success(
        `Autofilled ${result.facts.length} nutrient${result.facts.length === 1 ? "" : "s"} from label!`
      );
    } catch (err: any) {
      toast.error(err?.message || "Failed to scan nutrition label");
    } finally {
      setIsScanningNutrition(false);
    }
  };

  const handleNutritionFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file (JPG, PNG, WEBP)");
      return;
    }
    await processNutritionImage(file);
    e.target.value = "";
  };

  const handleOpenCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      nutritionCameraInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 } },
        audio: false,
      });
      streamRef.current = stream;
      setIsCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);
    } catch (err) {
      console.warn("Webcam/camera access failed, falling back to file capture:", err);
      nutritionCameraInputRef.current?.click();
    }
  };

  const handleCaptureCameraFrame = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      toast.error("Camera is still initializing, please wait a moment.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    stopCameraStream();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/png", 0.95)
    );
    if (blob) {
      await processNutritionImage(blob);
    }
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
      weight_variants: useWeightPricing
        ? [...weightVariants].filter((w) => w.grams > 0 && w.price > 0).sort((a, b) => a.grams - b.grams)
        : [],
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
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/75"
        />

        {/* Modal Window */}
        <div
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

                {/* Weight-Based Pricing (kg / g) */}
                <div className="p-4 rounded-2xl border border-primary/25 bg-primary/5 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-foreground">
                        Weight-Based Pricing (kg / g Options)
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Set rate per kg or per 100g to auto-price 100g, 200g, 500g &amp; 1kg packs, or edit each weight price individually.
                      </p>
                    </div>
                    <Switch
                      checked={useWeightPricing}
                      onCheckedChange={(checked) => {
                        setUseWeightPricing(checked);
                        if (checked && weightVariants.length === 0) {
                          const rate = Math.max(1, Number(ratePerKgInput) || 1600);
                          const generated = buildWeightVariantsFromRate(rate);
                          setWeightVariants(generated);
                          const baseG = parseWeightToGrams(netWeight);
                          const baseMatch = baseG ? generated.find((g) => g.grams === baseG) : generated[1];
                          if (baseMatch) setPrice(String(baseMatch.price));
                        }
                      }}
                    />
                  </div>

                  {useWeightPricing && (
                    <div className="space-y-4 pt-2 border-t border-primary/15">
                      {/* Rate Calculator Inputs */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-foreground block">
                            Price per 1 kg (₹ / kg)
                          </label>
                          <Input
                            type="number"
                            min="1"
                            step="1"
                            value={ratePerKgInput}
                            onChange={(e) => {
                              const val = e.target.value;
                              setRatePerKgInput(val);
                              const num = Number(val);
                              if (Number.isFinite(num) && num > 0) {
                                setRatePer100gInput(String(Math.round((num / 10) * 100) / 100));
                                const existingGrams =
                                  weightVariants.length > 0
                                    ? weightVariants.map((w) => w.grams)
                                    : [100, 200, 500, 1000];
                                const next = buildWeightVariantsFromRate(num, existingGrams);
                                setWeightVariants(next);
                                const baseG = parseWeightToGrams(netWeight);
                                const match = (baseG && next.find((w) => w.grams === baseG)) || next[0];
                                if (match) setPrice(String(match.price));
                              }
                            }}
                            placeholder="1600"
                            className="bg-background rounded-xl h-9 font-mono text-xs"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-foreground block">
                            Price per 100g (₹ / 100g) — equals ₹{(Number(ratePerKgInput || 0) / 1000).toFixed(2)}/g
                          </label>
                          <Input
                            type="number"
                            min="1"
                            step="1"
                            value={ratePer100gInput}
                            onChange={(e) => {
                              const val = e.target.value;
                              setRatePer100gInput(val);
                              const num100g = Number(val);
                              if (Number.isFinite(num100g) && num100g > 0) {
                                const perKg = Math.round(num100g * 10);
                                setRatePerKgInput(String(perKg));
                                const existingGrams =
                                  weightVariants.length > 0
                                    ? weightVariants.map((w) => w.grams)
                                    : [100, 200, 500, 1000];
                                const next = buildWeightVariantsFromRate(perKg, existingGrams);
                                setWeightVariants(next);
                                const baseG = parseWeightToGrams(netWeight);
                                const match = (baseG && next.find((w) => w.grams === baseG)) || next[0];
                                if (match) setPrice(String(match.price));
                              }
                            }}
                            placeholder="160"
                            className="bg-background rounded-xl h-9 font-mono text-xs"
                          />
                        </div>
                      </div>

                      {/* Pack Sizes Table */}
                      <div className="space-y-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                          Pack Weight Options &amp; Prices
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {weightVariants.map((wv) => (
                            <div
                              key={wv.grams}
                              className="flex items-center justify-between gap-2 bg-background border border-border/70 rounded-xl px-3 py-2"
                            >
                              <div className="min-w-0">
                                <span className="font-bold text-xs text-foreground block">
                                  {wv.label}
                                </span>
                                <span className="text-[10px] text-muted-foreground">
                                  ₹{(wv.price / wv.grams).toFixed(2)}/g
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs text-muted-foreground font-semibold">₹</span>
                                <Input
                                  type="number"
                                  min="1"
                                  step="1"
                                  value={wv.price}
                                  onChange={(e) => {
                                    const pVal = Math.max(1, Number(e.target.value) || 0);
                                    const next = weightVariants.map((item) =>
                                      item.grams === wv.grams ? { ...item, price: pVal } : item
                                    );
                                    setWeightVariants(next);
                                    const baseG = parseWeightToGrams(netWeight);
                                    if (baseG === wv.grams && pVal > 0) {
                                      setPrice(String(pVal));
                                    }
                                  }}
                                  className="w-20 h-8 rounded-lg font-mono text-xs text-right bg-card"
                                />
                                {weightVariants.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setWeightVariants((prev) =>
                                        prev.filter((item) => item.grams !== wv.grams)
                                      )
                                    }
                                    className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                                    title="Remove weight option"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Add Custom Weight Row */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Input
                          type="number"
                          min="1"
                          placeholder="250"
                          value={customWtAmount}
                          onChange={(e) => setCustomWtAmount(e.target.value)}
                          className="w-20 h-8 rounded-lg text-xs font-mono bg-background"
                        />
                        <select
                          value={customWtUnit}
                          onChange={(e) => setCustomWtUnit(e.target.value as "g" | "kg")}
                          className="h-8 rounded-lg border border-border bg-background px-2 text-xs font-semibold"
                        >
                          <option value="g">g</option>
                          <option value="kg">kg</option>
                        </select>
                        <Input
                          type="number"
                          min="1"
                          placeholder={`Auto ₹${Math.round(
                            ((Number(ratePerKgInput) || 1600) *
                              (customWtUnit === "kg"
                                ? (Number(customWtAmount) || 1) * 1000
                                : Number(customWtAmount) || 250)) /
                              1000
                          )}`}
                          value={customWtPrice}
                          onChange={(e) => setCustomWtPrice(e.target.value)}
                          className="w-28 h-8 rounded-lg text-xs font-mono bg-background"
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const amt = Number(customWtAmount);
                            if (!Number.isFinite(amt) || amt <= 0) {
                              toast.error("Enter a valid weight amount");
                              return;
                            }
                            const grams = customWtUnit === "kg" ? Math.round(amt * 1000) : Math.round(amt);
                            const autoPrice = Math.max(
                              1,
                              Math.round(((Number(ratePerKgInput) || 1600) * grams) / 1000)
                            );
                            const chosenPrice =
                              customWtPrice && Number(customWtPrice) > 0
                                ? Math.round(Number(customWtPrice))
                                : autoPrice;
                            const label = formatWeightLabel(grams);
                            setWeightVariants((prev) => {
                              const filtered = prev.filter((item) => item.grams !== grams);
                              return [...filtered, { label, grams, price: chosenPrice }].sort(
                                (a, b) => a.grams - b.grams
                              );
                            });
                            setCustomWtPrice("");
                            toast.success(`Added ${label} (₹${chosenPrice})`);
                          }}
                          className="h-8 rounded-lg text-xs font-semibold gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Pack Size
                        </Button>
                      </div>
                    </div>
                  )}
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
                {/* Scan / Upload Nutrition Label Card */}
                <div className="rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/5 via-background to-amber-500/5 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <ScanLine className="w-4 h-4 text-primary" />
                        <h3 className="text-xs sm:text-sm font-bold text-foreground">
                          Scan or Upload Packet Nutrition Label
                        </h3>
                        <Badge variant="secondary" className="text-[10px] font-semibold">
                          Auto-Fill
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Upload or take a clear photo of the back-of-pack Nutrition Facts box to autofill all values automatically.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <input
                        ref={nutritionFileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleNutritionFileUpload}
                        className="hidden"
                      />
                      <input
                        ref={nutritionCameraInputRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleNutritionFileUpload}
                        className="hidden"
                      />

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isScanningNutrition}
                        onClick={() => nutritionFileInputRef.current?.click()}
                        className="rounded-xl text-xs gap-1.5 border-primary/40 hover:bg-primary/10 cursor-pointer"
                      >
                        <UploadCloud className="w-3.5 h-3.5 text-primary" />
                        Upload Photo
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        disabled={isScanningNutrition}
                        onClick={isCameraOpen ? stopCameraStream : handleOpenCamera}
                        className="rounded-xl text-xs gap-1.5 font-semibold cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        {isCameraOpen ? "Close Camera" : "Scan with Camera"}
                      </Button>
                    </div>
                  </div>

                  {/* Merge vs Replace Mode toggle */}
                  <div className="flex items-center justify-between text-[11px] pt-1 border-t border-border/40 flex-wrap gap-2">
                    <span className="text-muted-foreground">
                      Tip: Crop or frame closely around the nutrition table for highest accuracy.
                    </span>
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                      <Switch
                        checked={mergeScanMode}
                        onCheckedChange={setMergeScanMode}
                      />
                      <span className="font-medium text-foreground">
                        {mergeScanMode ? "Merge with existing rows" : "Replace table on scan"}
                      </span>
                    </label>
                  </div>

                  {/* Live Camera Viewfinder */}
                  {isCameraOpen && (
                    <div className="rounded-xl overflow-hidden border border-primary/40 bg-black relative">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full max-h-64 object-contain mx-auto"
                      />
                      <div className="p-2.5 bg-card/90 backdrop-blur-sm flex items-center justify-between gap-2 border-t border-border/50">
                        <span className="text-xs text-muted-foreground">
                          Align the packet&apos;s Nutrition Facts table inside the frame
                        </span>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={stopCameraStream}
                            className="rounded-lg text-xs"
                          >
                            Cancel
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            onClick={handleCaptureCameraFrame}
                            className="rounded-lg text-xs font-bold gap-1.5"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            Capture &amp; Autofill
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Scan Progress & Preview */}
                  {(isScanningNutrition || scanPreviewUrl) && (
                    <div className="rounded-xl bg-background/80 border border-border/60 p-3 flex flex-col sm:flex-row items-start sm:items-center gap-3">
                      {scanPreviewUrl && (
                        <img
                          src={scanPreviewUrl}
                          alt="Scanned nutrition label"
                          className="w-16 h-16 rounded-lg object-cover border border-border/70 shrink-0"
                        />
                      )}
                      <div className="flex-1 min-w-0 w-full space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-foreground flex items-center gap-1.5">
                            {isScanningNutrition ? (
                              <RefreshCw className="w-3.5 h-3.5 animate-spin text-primary" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                            )}
                            {scanStatusLabel || "Label scanned"}
                          </span>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {scanProgress}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full bg-primary transition-all duration-300 rounded-full"
                            style={{ width: `${scanProgress}%` }}
                          />
                        </div>
                        {scanRawText && !isScanningNutrition && (
                          <button
                            type="button"
                            onClick={() => setShowRawScanText((v) => !v)}
                            className="text-[11px] text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            {showRawScanText ? "Hide raw scanned text" : "View raw scanned text"}
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {showRawScanText && scanRawText && (
                    <Textarea
                      readOnly
                      rows={4}
                      value={scanRawText}
                      className="text-[11px] font-mono bg-background/90 border-border/60 rounded-xl"
                    />
                  )}
                </div>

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
        </div>
      </div>
    </AnimatePresence>,
    document.body
  );
}
