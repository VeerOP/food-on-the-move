import { useParams, Link, useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Leaf, Zap, Heart, Award, CheckCircle, ChevronLeft, ChevronRight, ShoppingCart, Star, Zap as ZapIcon, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ProductReviewsSection } from "@/components/ProductReviewsSection";
import { useProductStats } from "@/lib/reviews";
import { useCart } from "@/hooks/use-cart";
import { useInventory } from "@/lib/inventory";
import { CATALOG } from "@/lib/catalog";
import { getProductDetails, useProducts } from "@/lib/products";
import { useHamperDraft } from "@/lib/hamperDraft";
import { parseWeightToGrams, weightVariantKey, getUnitRates } from "@/lib/weights";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { CartCounter } from "@/components/CartCounter";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import productCorn from "@/assets/product-corn-main.webp";
import productCornBack from "@/assets/product-woh-corn-thi-back.webp";
import productJowar from "@/assets/product-jowar-main.webp";
import productJowarBack from "@/assets/product-yeh-jowaari-back.webp";
import productQuinoa from "@/assets/product-quinoa-main.webp";
import productQuinoaBack from "@/assets/product-quinoa-se-quinoa-back.webp";
import productMultigrain from "@/assets/product-multigrain-main.webp";
import productMultigrainBack from "@/assets/product-hum-saath-back.webp";
import lifestyleQuinoa from "@/assets/lifestyle-quinoa.webp";
import lifestyleJowar from "@/assets/lifestyle-jowar.webp";
import lifestyleCorn from "@/assets/lifestyle-corn.webp";
import lifestyleMultigrain from "@/assets/lifestyle-multigrain.webp";

import coffeeWalnutCookies from "@/assets/coffee-walnut-cookies.webp";
import jowaarJaggeryCookies from "@/assets/jowaar-jaggery-cookies.webp";
import multigrainJaggeryCookies from "@/assets/multigrain-jaggery-cookies.webp";
import bajraJaggeryCookies from "@/assets/bajra-jaggery-cookies.webp";
import vanillaChocolateCookies from "@/assets/vanilla-chocolate-cookies.webp";
import chocochipsSticks from "@/assets/chocochips-sticks.webp";
import almondSticks from "@/assets/almond-sticks.webp";
import kunafa from "@/assets/kunafa.webp";
import milletBaklava from "@/assets/millet-baklava.webp";
import doubleChocolateCookies from "@/assets/double-chocolate-cookies.webp";
import fomoBottle from "@/assets/steel-bottle-new.webp";

const productsData: Record<string, any> = {
  "woh-corn-thi": {
    id: 1,
    name: "Woh Corn Thi",
    tagline: "Roasted Corn Puffs",
    description: "Crispy, golden, and bursting with Tomato and cheese flavour. Our corn puffs are the perfect blend of crunch and taste that will keep you coming back for more.",
    images: [productCorn, productCornBack],
    color: "from-blue-500/30 to-indigo-500/30",
    accentColor: "text-blue-400",
    features: [
      { icon: Leaf, text: "Non-Fried" },
      { icon: Zap, text: "Any Time Snacking" },
      { icon: Heart, text: "Zero Trans Fat" },
      { icon: Award, text: "Premium Quality" },
    ],
    mainIngredients: ["Corn Grits", "Rice Grits", "Rice Bran Oil", "Cheese Powder", "Tomato Powder", "Spices"],
    fullIngredients: "Corn Grits, Rice Grits, Edible Vegetable Oil (Rice Bran), Sugar, Maltodextrin, Iodised Salt, Starch Powder, Dehydrated Vegetable Powder (Onion, Garlic), Cheese Powder, Whey Powder, Flavour Enhancers (INS631, INS 627), Red Chilli Powder, Natural Colouring Substance (INS 160c), Acidity Regulator (330, 334, 262), Hydrolysed Vegetable Protein (Soya Based), Black Pepper Powder, Anticaking Agent (INS 551), Antioxidant (INS319), Tomato Powder, Spices & Condiments (Chili, Ginger, Nutmeg, Black Pepper, Clove, Cinnamon, Garlic, Onion), Citric Acid. Natural and Nature Identical Flavoring Substances (Cheese).",
    nutritionFacts: [
      { nutrient: "Energy", per100g: "439.3 Kcal", dailyValue: "22.0%" },
      { nutrient: "Protein", per100g: "6.45 g", dailyValue: "-" },
      { nutrient: "Carbohydrates", per100g: "76.81 g", dailyValue: "-" },
      { nutrient: "Total Sugars", per100g: "2.06 g", dailyValue: "-" },
      { nutrient: "Added Sugars", per100g: "ND < 0.1 g", dailyValue: "0.0%" },
      { nutrient: "Fat", per100g: "11.81 g", dailyValue: "17.6%" },
      { nutrient: "Saturated Fats", per100g: "5.42 g", dailyValue: "24.6%" },
      { nutrient: "Unsaturated Fats", per100g: "6.39 g", dailyValue: "-" },
      { nutrient: "Trans Fat", per100g: "ND < 0.5 g", dailyValue: "0.0%" },
      { nutrient: "Cholesterol", per100g: "ND < 0.2 mg", dailyValue: "-" },
      { nutrient: "Sodium", per100g: "726.9 mg", dailyValue: "36.3%" },
    ],
    benefits: [
      "Non-fried snack",
      "Any time snacking",
      "Zero Trans Fat",
      "Perfect for on-the-go",
    ],
    lifestyleImage: lifestyleCorn,
    lifestyleCaption: "Movie Night Essential",
  },
  "yeh-jowaari-hai-deewani": {
    id: 2,
    name: "Yeh Jowaari Hai Deewani",
    tagline: "Roasted Jowar Puffs",
    description: "Wholesome, gluten-free, and rich in fibre — for clean, sustained energy. Made from premium jowar (sorghum), these puffs are perfect for health-conscious snackers.",
    images: [productJowar, productJowarBack],
    color: "from-gray-500/30 to-zinc-500/30",
    accentColor: "text-gray-400",
    features: [
      { icon: Leaf, text: "Millet Power & Gluten-Free" },
      { icon: Zap, text: "Protein Rich" },
      { icon: Heart, text: "Zero Trans Fat" },
      { icon: Award, text: "Non-Fried" },
    ],
    mainIngredients: ["Jowar Flour", "Rice Grits", "Rice Bran Oil", "Mango Powder", "Tomato Powder", "Spices"],
    fullIngredients: "Jowar Flour, Rice Grits, Edible Vegetable Oil (Rice Bran), Sugar, Iodised Salt, Red Chilli Powder, Maltodextrin, Spices & Condiments, Mango Powder, Acidity Regulators (INS 330, INS 296), Coriander Powder, Flavour Enhancer (INS 627, INS631), Tomato Powder, Onion Powder and Anti Caking Agent (INS 551). Contains Added Flavour (Natural and Nature Identical Flavouring Substances - Paprika Oleoresin).",
    nutritionFacts: [
      { nutrient: "Energy", per100g: "441.1 Kcal", dailyValue: "22.1%" },
      { nutrient: "Protein", per100g: "7.12 g", dailyValue: "-" },
      { nutrient: "Carbohydrates", per100g: "72.83 g", dailyValue: "-" },
      { nutrient: "Total Sugars", per100g: "1.79 g", dailyValue: "-" },
      { nutrient: "Added Sugars", per100g: "ND < 0.1 g", dailyValue: "0.0%" },
      { nutrient: "Fat", per100g: "13.48 g", dailyValue: "20.1%" },
      { nutrient: "Saturated Fats", per100g: "6.28 g", dailyValue: "28.5%" },
      { nutrient: "Unsaturated Fats", per100g: "7.20 g", dailyValue: "-" },
      { nutrient: "Trans Fat", per100g: "ND < 0.5 g", dailyValue: "0.0%" },
      { nutrient: "Cholesterol", per100g: "ND < 2.0 mg", dailyValue: "-" },
      { nutrient: "Sodium", per100g: "730.1 mg", dailyValue: "36.5%" },
    ],
    benefits: [
      "Millet power",
      "Gluten free",
      "Non-fried",
      "Protein rich",
      "Zero Trans Fat",
      "Any time snacking",
    ],
    lifestyleImage: lifestyleJowar,
    lifestyleCaption: "Perfect Chai Partner",
  },
  "quinoa-se-quinoa-tak": {
    id: 3,
    name: "Quinoa se Quinoa Tak",
    tagline: "Roasted Quinoa Puffs",
    description: "Protein-packed, light, and crunchy — perfect for mindful snackers. Quinoa is a complete protein containing all nine essential amino acids.",
    images: [productQuinoa, productQuinoaBack],
    color: "from-gray-600/30 to-stone-500/30",
    accentColor: "text-stone-400",
    features: [
      { icon: Leaf, text: "Complete Protein" },
      { icon: Zap, text: "All 9 Amino Acids" },
      { icon: Heart, text: "Low Glycemic" },
      { icon: Award, text: "Superfood" },
    ],
    mainIngredients: ["Quinoa", "Jowar Flour", "Oats", "Rice Bran Oil", "Gram Grits", "Milk Solids"],
    fullIngredients: "Corn Grits, Rice Grits, Jowar Flour, Edible Vegetable Oil (Rice Bran), Quinoa, Oats, Gram Grits, Potato Flakes, Edible Vegetable Oil (Rice Bran Oil), Sugar, Iodised Salt, Milk Solids, Onion Powder, Parsley Leaves, Flavour Enhancer (INS 631, INS 627), Maltodextrin, Garlic Powder, Acidity Regulator (INS 330), Anticaking Agent (INS 341(iii), INS 551). Natural & Nature Identical Flavouring Substances (Cream, Onion). Allergen: Contains Milk.",
    nutritionFacts: [
      { nutrient: "Energy", per100g: "450.0 Kcal", dailyValue: "22.5%" },
      { nutrient: "Protein", per100g: "8.59 g", dailyValue: "-" },
      { nutrient: "Carbohydrates", per100g: "71.49 g", dailyValue: "-" },
      { nutrient: "Total Sugars", per100g: "1.55 g", dailyValue: "-" },
      { nutrient: "Added Sugars", per100g: "ND < 0.1 g", dailyValue: "0.0%" },
      { nutrient: "Fat", per100g: "14.41 g", dailyValue: "21.5%" },
      { nutrient: "Saturated Fats", per100g: "6.70 g", dailyValue: "30.5%" },
      { nutrient: "Unsaturated Fats", per100g: "7.71 g", dailyValue: "-" },
      { nutrient: "Trans Fat", per100g: "ND < 0.5 g", dailyValue: "0.0%" },
      { nutrient: "Cholesterol", per100g: "ND < 2.0 mg", dailyValue: "-" },
      { nutrient: "Sodium", per100g: "836.0 mg", dailyValue: "41.8%" },
      { nutrient: "Dietary Fibre", per100g: "4.94 mg", dailyValue: "-" },
    ],
    benefits: [
      "Complete plant protein",
      "Supports muscle recovery",
      "Great for weight management",
      "Rich in minerals",
    ],
    lifestyleImage: lifestyleQuinoa,
    lifestyleCaption: "Blockbuster Puffs",
  },
  "hum-saath-saath-hai": {
    id: 4,
    name: "Hum Saath Saath Hai",
    tagline: "Roasted Multigrain Puffs",
    description: "A delicious medley of grains, bringing together health and taste. The perfect combination of corn, jowar, quinoa, and oats for maximum nutrition.",
    images: [productMultigrain, productMultigrainBack],
    color: "from-orange-500/30 to-amber-500/30",
    accentColor: "text-orange-400",
    features: [
      { icon: Leaf, text: "Millet Power" },
      { icon: Zap, text: "Protein Rich" },
      { icon: Heart, text: "Non-Fried" },
      { icon: Award, text: "Any Time Snacking" },
    ],
    mainIngredients: ["Corn Grits", "Jowar Flour", "Quinoa", "Oats", "Gram Grits", "Rice Bran Oil"],
    fullIngredients: "Corn Grits, Rice Grits, Jowar Flour, Edible Vegetable Oil (Rice Bran), Quinoa, Oats, Gram Grits, Potato Flakes, Edible Vegetable Oil (Rice Bran Oil), Sugar, Iodised Salt, Milk Solids, Onion Powder, Parsley Leaves, Flavour Enhancer (INS 631, INS 627), Maltodextrin, Garlic Powder, Acidity Regulator (INS 330), Anticaking Agent (INS 341(iii), INS 551). Natural & Nature Identical Flavouring Substances (Cream, Onion). Allergen: Contains Milk.",
    nutritionFacts: [
      { nutrient: "Energy", per100g: "450.0 Kcal", dailyValue: "22.5%" },
      { nutrient: "Protein", per100g: "8.59 g", dailyValue: "-" },
      { nutrient: "Carbohydrates", per100g: "71.49 g", dailyValue: "-" },
      { nutrient: "Total Sugars", per100g: "1.55 g", dailyValue: "-" },
      { nutrient: "Added Sugars", per100g: "ND < 0.1 g", dailyValue: "0.0%" },
      { nutrient: "Fat", per100g: "14.41 g", dailyValue: "21.5%" },
      { nutrient: "Saturated Fats", per100g: "6.70 g", dailyValue: "30.5%" },
      { nutrient: "Unsaturated Fats", per100g: "7.71 g", dailyValue: "-" },
      { nutrient: "Trans Fat", per100g: "ND < 0.5 g", dailyValue: "0.0%" },
      { nutrient: "Cholesterol", per100g: "ND < 2.0 mg", dailyValue: "-" },
      { nutrient: "Sodium", per100g: "836.0 mg", dailyValue: "41.8%" },
      { nutrient: "Dietary Fibre", per100g: "4.94 mg", dailyValue: "-" },
    ],
    benefits: [
      "Millet power",
      "Non-fried",
      "Protein rich",
      "Any time snacking",
    ],
    lifestyleImage: lifestyleMultigrain,
    lifestyleCaption: "Guilt-free Snacking",
  },
  "double-chocolate-cookies": {
    id: 5,
    name: "Double Chocolate Cookies",
    tagline: "Rich Chocolatey Delight",
    description: "Crunchy outside, soft inside & loaded with rich chocolate chips. Baked with love and premium ingredients for the ultimate chocolate lovers.",
    images: [doubleChocolateCookies],
    color: "from-amber-900/40 to-yellow-800/30",
    accentColor: "text-amber-400",
    features: [
      { icon: Leaf, text: "100% Vegetarian" },
      { icon: Heart, text: "No Maida" },
      { icon: Zap, text: "Trans Fat Free" },
      { icon: Award, text: "No Preservatives" },
    ],
    mainIngredients: ["Wheat Flour", "Sugar", "Butter", "Chocolate Chips", "Cocoa Butter", "Cocoa Powder"],
    fullIngredients: "Wheat Flour, Sugar, Butter, Chocolate Chips, Cocoa Butter, Emulsifier (INS 322i), Cocoa Powder, Milk Solids, Vanilla Extract, Raising Agents (E500ii, E503ii), Iodized Salt.",
    nutritionFacts: [
      { nutrient: "Net Weight", per100g: "250g Container", dailyValue: "-" },
      { nutrient: "Shelf Life", per100g: "6 Months", dailyValue: "-" },
      { nutrient: "Trans Fat", per100g: "0 g", dailyValue: "0.0%" },
    ],
    benefits: ["Rich cocoa flavor", "No Maida", "Zero Trans Fat", "No artificial preservatives"],
  },
  "millet-baklava": {
    id: 6,
    name: "Millet Baklava",
    tagline: "Traditional • Delicious • Premium",
    description: "Exquisite traditional Middle-Eastern dessert reimagined with wholesome millets, desi ghee, almonds, cashews, pistachios, pure jaggery, honey, and saffron.",
    images: [milletBaklava],
    color: "from-amber-600/40 to-yellow-600/30",
    accentColor: "text-amber-300",
    features: [
      { icon: Leaf, text: "Made with Millets" },
      { icon: Heart, text: "No Maida" },
      { icon: Zap, text: "No Preservatives" },
      { icon: Award, text: "100% Vegetarian" },
    ],
    mainIngredients: ["Millet Flour", "Desi Ghee", "Almonds", "Cashews", "Pistachios", "Jaggery", "Honey"],
    fullIngredients: "Millet Flour, Desi Ghee, Nuts (Almonds, Cashews, Pistachios), Jaggery, Honey, Cardamom, Saffron. Allergen info: Contains Nuts and Milk.",
    nutritionFacts: [
      { nutrient: "Net Weight", per100g: "200g Pack", dailyValue: "-" },
      { nutrient: "Shelf Life", per100g: "30 Days", dailyValue: "-" },
    ],
    benefits: ["Rich in nuts & ghee", "Millet goodness", "No refined flour (No Maida)", "100% Vegetarian"],
  },
  "kunafa": {
    id: 7,
    name: "Kunafa",
    tagline: "Traditional • Delicious • Premium",
    description: "Crispy golden traditional dessert made with millet flour, rich ghee, premium nuts (almonds, cashews, pistachios), jaggery, cardamom, and aromatic saffron.",
    images: [kunafa],
    color: "from-amber-500/40 to-orange-500/30",
    accentColor: "text-orange-300",
    features: [
      { icon: Leaf, text: "Made with Millets" },
      { icon: Heart, text: "No Maida" },
      { icon: Zap, text: "No Preservatives" },
      { icon: Award, text: "100% Vegetarian" },
    ],
    mainIngredients: ["Millet Flour", "Ghee", "Almonds", "Cashews", "Pistachios", "Jaggery", "Cardamom"],
    fullIngredients: "Millet Flour, Ghee, Nuts (Almonds, Cashews, Pistachios), Jaggery, Milk, Cardamom, Saffron. Allergen info: Contains Nuts and Milk.",
    nutritionFacts: [
      { nutrient: "Net Weight", per100g: "200g Pack", dailyValue: "-" },
      { nutrient: "Shelf Life", per100g: "15 Days", dailyValue: "-" },
    ],
    benefits: ["Authentic crispy texture", "Prepared with pure ghee", "Nutrient rich millet base"],
  },
  "almond-sticks": {
    id: 8,
    name: "Almond Sticks",
    tagline: "Crunchy & Delicious",
    description: "Mouth-watering crunchy snack sticks baked with real almonds, butter, and wholesome ingredients. Any time is snack time!",
    images: [almondSticks],
    color: "from-yellow-600/40 to-amber-700/30",
    accentColor: "text-yellow-400",
    features: [
      { icon: Leaf, text: "Made with Real Almonds" },
      { icon: Heart, text: "No Maida" },
      { icon: Zap, text: "No Preservatives" },
      { icon: Award, text: "100% Vegetarian" },
    ],
    mainIngredients: ["Wheat Flour", "Sugar", "Butter", "Almonds (12%)", "Milk Solids"],
    fullIngredients: "Wheat Flour, Sugar, Butter, Almonds (12%), Milk Solids, Raising Agents (E500ii, E503ii), Iodized Salt.",
    nutritionFacts: [
      { nutrient: "Net Weight", per100g: "200g Jar", dailyValue: "-" },
      { nutrient: "Shelf Life", per100g: "6 Months", dailyValue: "-" },
    ],
    benefits: ["12% Real Almonds", "Crunchy & satisfying", "No Preservatives"],
  },
  "chocochips-sticks": {
    id: 9,
    name: "ChocoChips Sticks",
    tagline: "Crunchy & Delicious",
    description: "Crispy snack sticks studded with 13% rich choco chips and cocoa powder. Pure indulgence in every bite.",
    images: [chocochipsSticks],
    color: "from-amber-800/40 to-stone-700/30",
    accentColor: "text-amber-300",
    features: [
      { icon: Leaf, text: "Made with Millets" },
      { icon: Heart, text: "No Maida" },
      { icon: Zap, text: "No Preservatives" },
      { icon: Award, text: "13% Choco Chips" },
    ],
    mainIngredients: ["Wheat Flour", "Sugar", "Butter", "Choco Chips (13%)", "Cocoa Powder"],
    fullIngredients: "Wheat Flour, Sugar, Butter, Choco Chips (13%), Cocoa Powder, Milk Solids, Raising Agents (E500ii, E503ii), Iodized Salt.",
    nutritionFacts: [
      { nutrient: "Net Weight", per100g: "200g Jar", dailyValue: "-" },
      { nutrient: "Shelf Life", per100g: "6 Months", dailyValue: "-" },
    ],
    benefits: ["13% real chocolate chips", "Made with millets", "No Maida"],
  },
  "vanilla-chocolate-cookies": {
    id: 10,
    name: "Vanilla Chocolate Cookies",
    tagline: "Crunchy, Buttery & Delightfully Chocolatey",
    description: "Deliciously baked cookies combining fragrant vanilla extract with rich chocolate chips.",
    images: [vanillaChocolateCookies],
    color: "from-amber-600/40 to-amber-800/30",
    accentColor: "text-amber-300",
    features: [
      { icon: Leaf, text: "100% Vegetarian" },
      { icon: Heart, text: "No Maida" },
      { icon: Zap, text: "Trans Fat Free" },
      { icon: Award, text: "No Preservatives" },
    ],
    mainIngredients: ["Wheat Flour", "Sugar", "Butter", "Chocolate Chips", "Vanilla Extract"],
    fullIngredients: "Wheat Flour, Sugar, Butter, Chocolate Chips, Vanilla Extract, Milk Solids, Raising Agents (E500ii, E503ii), Iodized Salt.",
    nutritionFacts: [
      { nutrient: "Net Weight", per100g: "250g Jar", dailyValue: "-" },
      { nutrient: "Shelf Life", per100g: "6 Months", dailyValue: "-" },
    ],
    benefits: ["Buttery & crunchy", "Real vanilla extract", "Trans fat free"],
  },
  "fomo-steel-bottle": {
    id: 11,
    name: "FOMO Steel Bottle",
    tagline: "Premium Stainless Steel Bottle",
    description: "Sleek, durable, double-walled food-grade stainless steel bottle with Food On The Move branding. Keep your drinks cool or hot wherever you travel.",
    images: [fomoBottle],
    color: "from-emerald-600/40 to-teal-700/30",
    accentColor: "text-emerald-400",
    features: [
      { icon: Leaf, text: "Food Grade Steel" },
      { icon: Heart, text: "BPA Free" },
      { icon: Zap, text: "Eco Friendly" },
      { icon: Award, text: "Ergonomic Strap" },
    ],
    mainIngredients: ["100% Premium Stainless Steel", "Eco-friendly Lid & Strap"],
    fullIngredients: "High grade 304 Stainless Steel body, non-toxic BPA free silicone lid ring, durable carrying strap.",
    nutritionFacts: [
      { nutrient: "Capacity", per100g: "750 ml", dailyValue: "-" },
      { nutrient: "Material", per100g: "Stainless Steel", dailyValue: "-" },
    ],
    benefits: ["Eco-friendly & reusable", "Durable stainless steel", "Travel friendly strap"],
  },
};

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { products } = useProducts();
  const dynamicProduct = slug ? (products.find((p) => p.slug === slug) || getProductDetails(slug)) : null;

  const catalogEntry = (slug ? CATALOG[slug] : null) || (dynamicProduct ? {
    slug: dynamicProduct.slug,
    name: dynamicProduct.name,
    tagline: dynamicProduct.tagline,
    image: dynamicProduct.image || (dynamicProduct.images && dynamicProduct.images[0]) || "",
    price: dynamicProduct.price,
    category: dynamicProduct.category as any,
    moq: dynamicProduct.moq,
    isHamper: dynamicProduct.is_hamper,
    isSoldOut: dynamicProduct.is_sold_out || dynamicProduct.available_stock <= 0,
    stock: dynamicProduct.available_stock,
  } : null);

  const staticData = slug ? productsData[slug] : null;

  const product = dynamicProduct
    ? {
        id: dynamicProduct.slug,
        name: dynamicProduct.name,
        tagline: dynamicProduct.tagline,
        description:
          dynamicProduct.description ||
          staticData?.description ||
          `Delicious ${dynamicProduct.name} prepared with premium ingredients by Food On The Move.`,
        images:
          dynamicProduct.images && dynamicProduct.images.length > 0
            ? dynamicProduct.images
            : dynamicProduct.image
            ? [dynamicProduct.image]
            : staticData?.images || [],
        color: staticData?.color || "from-amber-600/40 to-yellow-600/30",
        accentColor: staticData?.accentColor || "text-amber-400",
        features:
          dynamicProduct.features && dynamicProduct.features.length > 0
            ? dynamicProduct.features.map((f: string) => ({ icon: Leaf, text: f }))
            : staticData?.features || [
                { icon: Leaf, text: "100% Vegetarian" },
                { icon: Heart, text: "No Preservatives" },
                { icon: Zap, text: "Premium Quality" },
                { icon: Award, text: "Made with Love" },
              ],
        mainIngredients:
          dynamicProduct.main_ingredients && dynamicProduct.main_ingredients.length > 0
            ? dynamicProduct.main_ingredients
            : staticData?.mainIngredients || ["Wholesome Ingredients", "Pure Ghee / Oil", "Natural Flavors"],
        fullIngredients:
          dynamicProduct.full_ingredients ||
          staticData?.fullIngredients ||
          "Made with high quality selected ingredients, natural spices & flavors.",
        nutritionFacts:
          dynamicProduct.nutrition_facts && dynamicProduct.nutrition_facts.length > 0
            ? dynamicProduct.nutrition_facts
            : staticData?.nutritionFacts || [
                { nutrient: "Quality", per100g: "100% Premium", dailyValue: "-" },
                { nutrient: "Preservatives", per100g: "Zero Preservatives", dailyValue: "-" },
              ],
        benefits:
          dynamicProduct.benefits && dynamicProduct.benefits.length > 0
            ? dynamicProduct.benefits
            : staticData?.benefits || ["100% Vegetarian", "No Preservatives", "Made with Love"],
        netWeight: dynamicProduct.net_weight,
        shelfLife: dynamicProduct.shelf_life,
        lifestyleImage: staticData?.lifestyleImage || null,
        lifestyleCaption: staticData?.lifestyleCaption || "",
      }
    : staticData;
  const { addToCart, getItemQuantity } = useCart();
  const { isSoldOut, getMRP, getImages, inventory } = useInventory();
  const { draft: hamperDraft, addItem: addToHamperDraft } = useHamperDraft();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const reviewStats = useProductStats(slug || "");

  const weightVariants = useMemo(
    () =>
      dynamicProduct?.weight_variants ||
      (slug ? CATALOG[slug]?.weightVariants : undefined) ||
      [],
    [dynamicProduct?.weight_variants, slug]
  );

  const defaultWeightGrams = useMemo(() => {
    if (weightVariants.length === 0) return null;
    const parsedBase = parseWeightToGrams(
      dynamicProduct?.net_weight || (slug ? CATALOG[slug]?.netWeight : undefined)
    );
    const match = parsedBase ? weightVariants.find((w) => w.grams === parsedBase) : null;
    return match ? match.grams : weightVariants[0].grams;
  }, [weightVariants, dynamicProduct?.net_weight, slug]);

  const [selectedGrams, setSelectedGrams] = useState<number | null>(defaultWeightGrams);

  useEffect(() => {
    setSelectedGrams(defaultWeightGrams);
  }, [defaultWeightGrams, slug]);

  const activeWeightVariant = useMemo(() => {
    if (weightVariants.length === 0) return null;
    return weightVariants.find((w) => w.grams === selectedGrams) || weightVariants[0];
  }, [weightVariants, selectedGrams]);

  const isCurrentItemSoldOut = slug ? isSoldOut(slug) : false;
  const basePrice = slug ? getMRP(slug) : (catalogEntry?.price ?? 0);
  const currentPrice = activeWeightVariant ? activeWeightVariant.price : basePrice;
  const activeVariantKey = activeWeightVariant
    ? weightVariantKey(activeWeightVariant.grams)
    : "single";
  const unitRates = useMemo(
    () =>
      activeWeightVariant
        ? getUnitRates(weightVariants, basePrice, dynamicProduct?.net_weight)
        : null,
    [activeWeightVariant, weightVariants, basePrice, dynamicProduct?.net_weight]
  );
  const invCustomImgs = slug ? inventory[slug]?.images : null;
  const productImages =
    Array.isArray(invCustomImgs) && invCustomImgs.length > 0
      ? invCustomImgs
      : product?.images && product.images.length > 0
      ? product.images
      : slug
      ? getImages(slug)
      : catalogEntry?.image
      ? [catalogEntry.image]
      : [];
  const qtyInHamper = catalogEntry ? (hamperDraft[catalogEntry.slug] || 0) : 0;

  const handleAddToHamper = () => {
    if (!catalogEntry || isCurrentItemSoldOut || catalogEntry.isHamper) return;
    addToHamperDraft(catalogEntry.slug, 1);
    toast.success(`Added "${catalogEntry.name}" to your Custom Hamper!`, {
      action: {
        label: "Open Hamper",
        onClick: () => navigate("/hampers"),
      },
    });
  };

  const handleAdd = async () => {
    if (!catalogEntry || isCurrentItemSoldOut) return;
    setAdding(true);
    await addToCart(catalogEntry.slug, {
      qty: 1,
      variant: activeVariantKey,
      ...(activeWeightVariant ? { priceOverride: activeWeightVariant.price } : {}),
    });
    setAdding(false);
  };

  const handleBuyNow = async () => {
    if (!catalogEntry || isCurrentItemSoldOut) return;
    setAdding(true);
    await addToCart(catalogEntry.slug, {
      qty: 1,
      variant: activeVariantKey,
      ...(activeWeightVariant ? { priceOverride: activeWeightVariant.price } : {}),
    });
    setAdding(false);
    navigate("/checkout");
  };


  const location = useLocation();

  const handleBackClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (location.state?.from) {
      navigate(location.state.from);
    } else if (window.history.length > 2) {
      navigate(-1);
    } else {
      navigate("/products");
    }
  };

  const scrollToReviews = () => {
    const el = document.getElementById("product-reviews");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      window.history.replaceState(null, "", "#product-reviews");
    }
  };

  // Scroll to reviews if hash is present, or top when page loads
  useEffect(() => {
    if (location.hash === "#product-reviews" || location.hash === "#reviews") {
      const timer = setTimeout(() => {
        const el = document.getElementById("product-reviews");
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 350);
      return () => clearTimeout(timer);
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [slug, location.hash]);

  if (!product) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="font-display text-4xl mb-4">Product Not Found</h1>
          <button onClick={handleBackClick} className="inline-flex items-center gap-2 text-primary hover:underline font-medium">
            <ArrowLeft className="w-4 h-4" /> Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      {/* Hero Section */}
      <section className="pt-32 pb-16 relative overflow-hidden">
        <div className={`absolute inset-0 bg-gradient-to-br ${product.color} opacity-50`} />
        <div className="absolute top-1/4 right-0 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[150px]" />
        
        <div className="section-container relative">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <button 
              onClick={handleBackClick} 
              className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors mb-8 text-sm font-semibold cursor-pointer bg-transparent border-0 outline-none"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Products
            </button>
          </motion.div>

          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Product Image Carousel */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, type: "spring" }}
              className="relative flex justify-center"
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${product.color} rounded-full blur-[100px] opacity-60`} />
              <div className="relative z-10 w-full max-w-md">
                <Carousel className="w-full">
                  <CarouselContent>
                    {productImages.map((image, index) => (
                      <CarouselItem key={index}>
                        <motion.div
                          className="flex items-center justify-center p-4"
                          animate={{ y: [0, -10, 0] }}
                          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                        >
                          <img
                            src={image}
                            alt={`${product.name} - View ${index + 1}`}
                            loading="lazy"
                            decoding="async"
                            className="w-full max-w-sm drop-shadow-2xl"
                          />
                        </motion.div>
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                  <CarouselPrevious className="left-0 bg-card/80 border-border hover:bg-card text-foreground" />
                  <CarouselNext className="right-0 bg-card/80 border-border hover:bg-card text-foreground" />
                </Carousel>
                {/* Slide indicators */}
                <div className="flex justify-center gap-2 mt-4">
                  {productImages.map((_, index) => (
                    <div
                      key={index}
                      className="w-2 h-2 rounded-full bg-muted-foreground/30"
                    />
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Product Info */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <span className={`${product.accentColor} font-semibold uppercase tracking-wider text-sm`}>
                {product.tagline}
              </span>
              <div className="flex items-center gap-4 flex-wrap mb-3">
                <h1 className="font-display text-5xl md:text-6xl lg:text-7xl mt-2 text-foreground">
                  {product.name}
                </h1>
                {isCurrentItemSoldOut && (
                  <span className="bg-destructive text-destructive-foreground text-sm font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-xl shadow-md mt-2">
                    Sold Out
                  </span>
                )}
              </div>

              {/* Standout Interactive Rating Button - Clicking scrolls directly to reviews */}
              <div className="flex items-center gap-3 mb-6 flex-wrap">
                <button
                  type="button"
                  onClick={scrollToReviews}
                  title="Click to view all reviews"
                  className="group inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-gradient-to-r from-amber-500/15 via-amber-400/10 to-amber-500/15 hover:from-amber-500/25 hover:via-amber-400/20 hover:to-amber-500/25 border-2 border-amber-500/40 hover:border-amber-500/70 shadow-md shadow-amber-500/10 hover:shadow-lg hover:shadow-amber-500/20 transition-all duration-300 active:scale-95 cursor-pointer text-left"
                >
                  {reviewStats.count > 0 ? (
                    <>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 sm:w-4.5 sm:h-4.5 transition-transform duration-200 group-hover:scale-110 ${
                              s <= Math.round(reviewStats.average)
                                ? "fill-amber-400 text-amber-400 drop-shadow-[0_2px_4px_rgba(251,191,36,0.6)]"
                                : "text-amber-400/30 fill-amber-400/10"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-sm sm:text-base font-black text-foreground font-display ml-1">
                        {reviewStats.average.toFixed(1)}
                      </span>
                      <span className="text-xs sm:text-sm font-semibold text-muted-foreground group-hover:text-foreground transition-colors flex items-center gap-1">
                        ({reviewStats.count} {reviewStats.count === 1 ? "review" : "reviews"})
                        <span className="hidden sm:inline text-primary font-bold ml-1 group-hover:translate-y-0.5 transition-transform">
                          ↓ View Reviews
                        </span>
                      </span>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className="w-4 h-4 text-amber-400 fill-amber-400/30 group-hover:fill-amber-400 transition-all duration-200 group-hover:scale-110"
                          />
                        ))}
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-foreground">
                        No reviews yet — be the first to rate!
                      </span>
                      <span className="text-xs text-primary font-bold group-hover:translate-y-0.5 transition-transform">
                        ↓ Write Review
                      </span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-muted-foreground text-lg leading-relaxed mb-8">
                {product.description}
              </p>
              {/* Lifestyle Image - Added per update request */}
              {product.lifestyleImage && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                  className="mb-8 relative rounded-2xl overflow-hidden border border-border/50 shadow-2xl"
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-10" />
                  <img 
                    src={product.lifestyleImage} 
                    alt={`${product.name} - ${product.lifestyleCaption}`}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-auto object-cover"
                  />
                  <div className="absolute bottom-4 left-6 z-20">
                    <span className="text-white/80 text-xs font-mono uppercase tracking-widest mb-1 block">Scene 01</span>
                    <p className="text-white font-display text-xl">{product.lifestyleCaption}</p>
                  </div>
                </motion.div>
              )}


              {/* Features */}
              <div className="grid grid-cols-2 gap-4 mb-8">
                {product.features.map((feature, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.4 + index * 0.1 }}
                    className="flex items-center gap-3 bg-card/50 border border-border/50 rounded-xl p-4"
                  >
                    <feature.icon className={`w-5 h-5 ${product.accentColor}`} />
                    <span className="text-foreground text-sm font-medium">{feature.text}</span>
                  </motion.div>
                ))}
              </div>

              {/* Pack Weight Selector (kg / g) */}
              {weightVariants.length > 0 && activeWeightVariant && (
                <div className="mb-6 p-4 rounded-2xl bg-card/80 border border-border/70 space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Select Pack Weight (g / kg)
                    </span>
                    {unitRates && unitRates.perKg > 0 && (
                      <span className="text-xs font-semibold text-primary">
                        ₹{unitRates.perGram.toFixed(2)}/g • ₹{unitRates.perKg.toLocaleString("en-IN")}/kg
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {weightVariants.map((wv) => {
                      const isSelected = wv.grams === activeWeightVariant.grams;
                      return (
                        <button
                          key={wv.grams}
                          type="button"
                          onClick={() => setSelectedGrams(wv.grams)}
                          className={cn(
                            "px-3.5 py-2 rounded-xl border text-left transition-all cursor-pointer",
                            isSelected
                              ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20"
                              : "bg-background border-border hover:border-primary/40 text-foreground"
                          )}
                        >
                          <span className="block text-xs font-bold">{wv.label}</span>
                          <span
                            className={cn(
                              "block text-[11px] font-semibold",
                              isSelected ? "text-primary-foreground/90" : "text-muted-foreground"
                            )}
                          >
                            ₹{wv.price}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Order Buttons */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.8 }}
                className="space-y-4 pt-2"
              >
                <div className="flex flex-col sm:flex-row gap-3">
                  {catalogEntry?.isHamper ? (
                    <Button
                      type="button"
                      variant="hero"
                      size="lg"
                      onClick={() => navigate(`/hampers?hamper=${catalogEntry.slug}`)}
                      className="w-full sm:w-auto flex items-center justify-center gap-2 shadow-lg shadow-primary/25 cursor-pointer"
                    >
                      <Gift className="w-4 h-4" />
                      Customize Flavours &amp; Add — ₹{currentPrice}
                    </Button>
                  ) : isCurrentItemSoldOut ? (
                    <Button
                      disabled
                      size="lg"
                      className="w-full sm:w-auto bg-muted text-muted-foreground cursor-not-allowed border border-border/55"
                    >
                      Sold Out
                    </Button>
                  ) : (
                    catalogEntry && (
                      <>
                        {getItemQuantity(catalogEntry.slug, activeVariantKey) > 0 ? (
                          <>
                            <div className="flex items-center">
                              <CartCounter
                                slug={catalogEntry.slug}
                                variant={activeVariantKey}
                                size="lg"
                                className="w-full sm:w-auto min-w-[160px] justify-between h-11"
                              />
                            </div>
                            <Button
                              variant="glow"
                              size="lg"
                              className="w-full sm:w-auto flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-primary/25"
                              onClick={() => navigate("/cart")}
                            >
                              <ShoppingCart className="w-4 h-4" />
                              View in Cart
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              variant="hero"
                              size="lg"
                              className="w-full sm:w-auto flex items-center justify-center gap-2 shadow-lg shadow-primary/25 cursor-pointer"
                              onClick={handleAdd}
                              disabled={adding}
                            >
                              <ShoppingCart className="w-4 h-4" />
                              {adding ? "Adding..." : `Add to Cart — ₹${currentPrice}`}
                            </Button>
                            <Button
                              variant="glow"
                              size="lg"
                              className="w-full sm:w-auto flex items-center justify-center gap-2 cursor-pointer"
                              onClick={handleBuyNow}
                              disabled={adding}
                            >
                              <ZapIcon className="w-4 h-4" />
                              Buy Now
                            </Button>
                          </>
                        )}
                      </>
                    )
                  )}
                  {!isCurrentItemSoldOut && catalogEntry && !catalogEntry.isHamper && (
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      onClick={handleAddToHamper}
                      className="w-full sm:w-auto border-primary/40 text-primary hover:bg-primary/10 gap-2 cursor-pointer"
                    >
                      <Gift className="w-4 h-4" />
                      {qtyInHamper > 0 ? `Add Another to Hamper (${qtyInHamper} in tray)` : "Add to Custom Hamper"}
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto"
                    asChild
                  >
                    <a href="https://www.jiomart.com/groceries/b/food-on-the-move/220251" target="_blank" rel="noopener noreferrer">
                      Buy on JioMart
                    </a>
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>




      {/* Details Section */}
      <section className="py-16">
        <div className="section-container">
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Ingredients */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="bg-card border border-border/50 rounded-3xl p-8"
            >
              <h2 className="font-display text-2xl mb-4 text-foreground">Key Ingredients</h2>
              <p className="text-muted-foreground text-sm mb-6">Made with quality ingredients</p>
              
              {/* Main Ingredients as Badges */}
              <div className="flex flex-wrap gap-2 mb-6">
                {product.mainIngredients.map((ingredient, index) => (
                  <motion.span
                    key={index}
                    initial={{ opacity: 0, scale: 0.8 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-primary/10 border border-primary/20 text-sm font-medium text-foreground`}
                  >
                    <Leaf className={`w-3.5 h-3.5 ${product.accentColor}`} />
                    {ingredient}
                  </motion.span>
                ))}
              </div>

              {/* Full Ingredients in Collapsible */}
              <details className="group">
                <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2">
                  <span>View full ingredients list</span>
                  <ChevronRight className="w-4 h-4 transition-transform group-open:rotate-90" />
                </summary>
                <p className="mt-3 text-xs text-muted-foreground leading-relaxed border-t border-border/30 pt-3">
                  {product.fullIngredients}
                </p>
              </details>
            </motion.div>

            {/* Nutrition Facts */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="bg-card border border-border/50 rounded-3xl p-8"
            >
              <h2 className="font-display text-2xl mb-4 text-foreground">Nutrition Highlights</h2>
              <p className="text-muted-foreground text-sm mb-6">Per 100g serving</p>
              
              {/* Key Nutrients as Cards */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                {product.nutritionFacts.slice(0, 4).map((item, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.8 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className="bg-background/50 border border-border/30 rounded-xl p-3 text-center"
                  >
                    <span className={`text-lg font-bold ${product.accentColor}`}>{item.per100g}</span>
                    <p className="text-xs text-muted-foreground mt-1">{item.nutrient}</p>
                  </motion.div>
                ))}
              </div>

              {/* Full Nutrition Table in Collapsible */}
              <details className="group">
                <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2">
                  <span>View complete nutrition facts</span>
                  <ChevronRight className="w-4 h-4 transition-transform group-open:rotate-90" />
                </summary>
                <div className="mt-3 border-t border-border/30 pt-3 space-y-2">
                  <div className="flex justify-between items-center text-xs text-muted-foreground pb-2 mb-1">
                    <span>Nutrient</span>
                    <div className="flex gap-3">
                      <span className="w-16 text-right">Value</span>
                      <span className="w-12 text-right">% DV</span>
                    </div>
                  </div>
                  {product.nutritionFacts.map((item, index) => (
                    <div key={index} className="flex justify-between items-center text-xs border-b border-border/20 pb-1.5">
                      <span className="text-muted-foreground">{item.nutrient}</span>
                      <div className="flex gap-3">
                        <span className={`font-medium ${product.accentColor} w-16 text-right`}>{item.per100g}</span>
                        <span className="text-muted-foreground w-12 text-right">{item.dailyValue}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-muted-foreground text-xs mt-3">*Approximate values. Based on 2000kcal diet.</p>
              </details>
            </motion.div>

            {/* Benefits */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="bg-card border border-border/50 rounded-3xl p-8"
            >
              <h2 className="font-display text-2xl mb-6 text-foreground">Benefits</h2>
              <ul className="space-y-3">
                {product.benefits.map((benefit, index) => (
                  <li key={index} className="flex items-center gap-3 text-muted-foreground">
                    <Heart className={`w-4 h-4 ${product.accentColor}`} />
                    {benefit}
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Customer Reviews Section */}
      <ProductReviewsSection productSlug={slug || ""} productName={product.name} />

      {/* CTA Section */}
      <section className="py-16">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className={`bg-gradient-to-br ${product.color} rounded-3xl p-12 text-center relative overflow-hidden`}
          >
            <div className="absolute inset-0 bg-card/80 backdrop-blur-sm" />
            <div className="relative z-10">
              <h2 className="font-display text-4xl md:text-5xl mb-4 text-foreground">
                Ready to Taste the <span className="text-gradient">Difference</span>?
              </h2>
              <p className="text-muted-foreground text-lg mb-8 max-w-xl mx-auto">
                Experience the bold flavors and wholesome goodness of {product.name}.
              </p>
              <div className="flex flex-wrap gap-4 justify-center">
                <Link to="/#contact">
                  <Button size="lg" className="btn-primary">
                    Contact Us
                  </Button>
                </Link>
                <Link to="/#products">
                  <Button size="lg" variant="outline">
                    View All Products
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
