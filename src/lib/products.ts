import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CATALOG, CatalogProduct, ProductCategory } from "@/lib/catalog";
import { updateProductStock, updateProductMRP, updateProductImages } from "@/lib/inventory";

// Assets imports for built-in initial catalog
import productCorn from "@/assets/product-corn-main.webp";
import productCornBack from "@/assets/product-woh-corn-thi-back.webp";
import productJowar from "@/assets/product-jowar-main.webp";
import productJowarBack from "@/assets/product-yeh-jowaari-back.webp";
import productQuinoa from "@/assets/product-quinoa-main.webp";
import productQuinoaBack from "@/assets/product-quinoa-se-quinoa-back.webp";
import productMultigrain from "@/assets/product-multigrain-main.webp";
import productMultigrainBack from "@/assets/product-hum-saath-back.webp";
import fomoBottle from "@/assets/steel-bottle-new.webp";
import hamperClassic from "@/assets/hamper-classic.webp";
import hamperFitness from "@/assets/hamper-fitness.webp";
import hamperParty from "@/assets/hamper-party.webp";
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
import nachniJaggeryCookies from "@/assets/nachni-jaggery-cookies.webp";
import oatsSticks from "@/assets/oats-sticks.webp";

export type ProductNutritionFact = {
  nutrient: string;
  per100g: string;
  dailyValue?: string;
};

export type Product = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  price: number; // MRP in INR
  category: ProductCategory | string;
  image: string; // main display image
  images: string[]; // all images
  initial_stock: number;
  sold_stock: number;
  available_stock: number;
  moq?: number;
  is_hamper?: boolean;
  is_sold_out?: boolean;
  is_active?: boolean;
  is_custom?: boolean;
  main_ingredients: string[];
  full_ingredients: string;
  features: string[];
  nutrition_facts: ProductNutritionFact[];
  benefits: string[];
  net_weight?: string;
  shelf_life?: string;
  created_at?: string;
  updated_at?: string;
};

export const DEFAULT_PRODUCTS: Product[] = [
  {
    slug: "woh-corn-thi",
    name: "Woh Corn Thi",
    tagline: "Roasted Corn Puffs",
    description: "Crispy, golden, and bursting with Tomato and cheese flavour. Our corn puffs are the perfect blend of crunch and taste that will keep you coming back for more.",
    price: 60,
    category: "puffs",
    image: productCorn,
    images: [productCorn, productCornBack],
    initial_stock: 100,
    sold_stock: 0,
    available_stock: 100,
    main_ingredients: ["Corn Grits", "Rice Grits", "Rice Bran Oil", "Cheese Powder", "Tomato Powder", "Spices"],
    full_ingredients: "Corn Grits, Rice Grits, Edible Vegetable Oil (Rice Bran), Sugar, Maltodextrin, Iodised Salt, Starch Powder, Dehydrated Vegetable Powder (Onion, Garlic), Cheese Powder, Whey Powder, Flavour Enhancers (INS631, INS 627), Red Chilli Powder, Natural Colouring Substance (INS 160c), Acidity Regulator (330, 334, 262), Hydrolysed Vegetable Protein (Soya Based), Black Pepper Powder, Anticaking Agent (INS 551), Antioxidant (INS319), Tomato Powder, Spices & Condiments (Chili, Ginger, Nutmeg, Black Pepper, Clove, Cinnamon, Garlic, Onion), Citric Acid. Natural and Nature Identical Flavoring Substances (Cheese).",
    features: ["Non-Fried", "Any Time Snacking", "Zero Trans Fat", "Premium Quality"],
    nutrition_facts: [
      { nutrient: "Energy", per100g: "439.3 Kcal", dailyValue: "22.0%" },
      { nutrient: "Protein", per100g: "6.45 g", dailyValue: "-" },
      { nutrient: "Carbohydrates", per100g: "76.81 g", dailyValue: "-" },
      { nutrient: "Fat", per100g: "11.81 g", dailyValue: "17.6%" },
      { nutrient: "Sodium", per100g: "726.9 mg", dailyValue: "36.3%" },
    ],
    benefits: ["Non-fried snack", "Any time snacking", "Zero Trans Fat", "Perfect for on-the-go"],
    net_weight: "70g Pack",
    shelf_life: "6 Months",
    is_active: true,
  },
  {
    slug: "yeh-jowaari-hai-deewani",
    name: "Yeh Jowaari Hai Deewani",
    tagline: "Roasted Jowar Puffs",
    description: "Wholesome, gluten-free, and rich in fibre — for clean, sustained energy. Made from premium jowar (sorghum), these puffs are perfect for health-conscious snackers.",
    price: 60,
    category: "puffs",
    image: productJowar,
    images: [productJowar, productJowarBack],
    initial_stock: 100,
    sold_stock: 0,
    available_stock: 100,
    main_ingredients: ["Jowar Flour", "Rice Grits", "Rice Bran Oil", "Mango Powder", "Tomato Powder", "Spices"],
    full_ingredients: "Jowar Flour, Rice Grits, Edible Vegetable Oil (Rice Bran), Sugar, Iodised Salt, Red Chilli Powder, Maltodextrin, Spices & Condiments, Mango Powder, Acidity Regulators (INS 330, INS 296), Coriander Powder, Flavour Enhancer (INS 627, INS631), Tomato Powder, Onion Powder and Anti Caking Agent (INS 551). Contains Added Flavour (Natural and Nature Identical Flavouring Substances - Paprika Oleoresin).",
    features: ["Millet Power & Gluten-Free", "Protein Rich", "Zero Trans Fat", "Non-Fried"],
    nutrition_facts: [
      { nutrient: "Energy", per100g: "441.1 Kcal", dailyValue: "22.1%" },
      { nutrient: "Protein", per100g: "7.12 g", dailyValue: "-" },
      { nutrient: "Carbohydrates", per100g: "72.83 g", dailyValue: "-" },
      { nutrient: "Fat", per100g: "13.48 g", dailyValue: "20.1%" },
      { nutrient: "Sodium", per100g: "730.1 mg", dailyValue: "36.5%" },
    ],
    benefits: ["Millet power", "Gluten free", "Non-fried", "Protein rich", "Zero Trans Fat"],
    net_weight: "70g Pack",
    shelf_life: "6 Months",
    is_active: true,
  },
  {
    slug: "quinoa-se-quinoa-tak",
    name: "Quinoa se Quinoa Tak",
    tagline: "Roasted Quinoa Puffs",
    description: "Protein-packed, light, and crunchy — perfect for mindful snackers. Quinoa is a complete protein containing all nine essential amino acids.",
    price: 60,
    category: "puffs",
    image: productQuinoa,
    images: [productQuinoa, productQuinoaBack],
    initial_stock: 100,
    sold_stock: 0,
    available_stock: 100,
    main_ingredients: ["Quinoa", "Jowar Flour", "Oats", "Rice Bran Oil", "Gram Grits", "Milk Solids"],
    full_ingredients: "Corn Grits, Rice Grits, Jowar Flour, Edible Vegetable Oil (Rice Bran), Quinoa, Oats, Gram Grits, Potato Flakes, Edible Vegetable Oil (Rice Bran Oil), Sugar, Iodised Salt, Milk Solids, Onion Powder, Parsley Leaves, Flavour Enhancer (INS 631, INS 627), Maltodextrin, Garlic Powder, Acidity Regulator (INS 330), Anticaking Agent (INS 341(iii), INS 551). Natural & Nature Identical Flavouring Substances (Cream, Onion). Allergen: Contains Milk.",
    features: ["Complete Protein", "All 9 Amino Acids", "Low Glycemic", "Superfood"],
    nutrition_facts: [
      { nutrient: "Energy", per100g: "450.0 Kcal", dailyValue: "22.5%" },
      { nutrient: "Protein", per100g: "8.59 g", dailyValue: "-" },
      { nutrient: "Carbohydrates", per100g: "71.49 g", dailyValue: "-" },
      { nutrient: "Fat", per100g: "14.41 g", dailyValue: "21.5%" },
      { nutrient: "Sodium", per100g: "836.0 mg", dailyValue: "41.8%" },
    ],
    benefits: ["Complete plant protein", "Supports muscle recovery", "Great for weight management"],
    net_weight: "70g Pack",
    shelf_life: "6 Months",
    is_active: true,
  },
  {
    slug: "hum-saath-saath-hai",
    name: "Hum Saath Saath Hai",
    tagline: "Roasted Multigrain Puffs",
    description: "A delicious medley of grains, bringing together health and taste. The perfect combination of corn, jowar, quinoa, and oats for maximum nutrition.",
    price: 60,
    category: "puffs",
    image: productMultigrain,
    images: [productMultigrain, productMultigrainBack],
    initial_stock: 100,
    sold_stock: 0,
    available_stock: 100,
    main_ingredients: ["Corn Grits", "Jowar Flour", "Quinoa", "Oats", "Gram Grits", "Rice Bran Oil"],
    full_ingredients: "Corn Grits, Rice Grits, Jowar Flour, Edible Vegetable Oil (Rice Bran), Quinoa, Oats, Gram Grits, Potato Flakes, Edible Vegetable Oil (Rice Bran Oil), Sugar, Iodised Salt, Milk Solids, Onion Powder, Parsley Leaves, Flavour Enhancer (INS 631, INS 627), Maltodextrin, Garlic Powder, Acidity Regulator (INS 330), Anticaking Agent (INS 341(iii), INS 551). Natural & Nature Identical Flavouring Substances (Cream, Onion). Allergen: Contains Milk.",
    features: ["Millet Power", "Protein Rich", "Non-Fried", "Any Time Snacking"],
    nutrition_facts: [
      { nutrient: "Energy", per100g: "450.0 Kcal", dailyValue: "22.5%" },
      { nutrient: "Protein", per100g: "8.59 g", dailyValue: "-" },
      { nutrient: "Carbohydrates", per100g: "71.49 g", dailyValue: "-" },
      { nutrient: "Fat", per100g: "14.41 g", dailyValue: "21.5%" },
      { nutrient: "Sodium", per100g: "836.0 mg", dailyValue: "41.8%" },
    ],
    benefits: ["Millet power", "Non-fried", "Protein rich", "Any time snacking"],
    net_weight: "70g Pack",
    shelf_life: "6 Months",
    is_active: true,
  },
  {
    slug: "double-chocolate-cookies",
    name: "Double Chocolate Cookies",
    tagline: "Rich Chocolatey Delight",
    description: "Crunchy outside, soft inside & loaded with rich chocolate chips. Baked with love and premium ingredients for the ultimate chocolate lovers.",
    price: 310,
    category: "cookies",
    image: doubleChocolateCookies,
    images: [doubleChocolateCookies],
    initial_stock: 8,
    sold_stock: 3,
    available_stock: 5,
    main_ingredients: ["Wheat Flour", "Sugar", "Butter", "Chocolate Chips", "Cocoa Butter", "Cocoa Powder"],
    full_ingredients: "Wheat Flour, Sugar, Butter, Chocolate Chips, Cocoa Butter, Emulsifier (INS 322i), Cocoa Powder, Milk Solids, Vanilla Extract, Raising Agents (E500ii, E503ii), Iodized Salt.",
    features: ["100% Vegetarian", "No Maida", "Trans Fat Free", "No Preservatives"],
    nutrition_facts: [
      { nutrient: "Net Weight", per100g: "250g Jar", dailyValue: "-" },
      { nutrient: "Shelf Life", per100g: "6 Months", dailyValue: "-" },
      { nutrient: "Trans Fat", per100g: "0 g", dailyValue: "0.0%" },
    ],
    benefits: ["Rich cocoa flavor", "No Maida", "Zero Trans Fat", "No artificial preservatives"],
    net_weight: "250g Jar",
    shelf_life: "6 Months",
    is_active: true,
  },
  {
    slug: "millet-baklava",
    name: "Millet Baklava",
    tagline: "Traditional • Delicious • Premium",
    description: "Exquisite traditional Middle-Eastern dessert reimagined with wholesome millets, desi ghee, almonds, cashews, pistachios, pure jaggery, honey, and saffron.",
    price: 245,
    category: "sweets",
    image: milletBaklava,
    images: [milletBaklava],
    initial_stock: 5,
    sold_stock: 0,
    available_stock: 5,
    main_ingredients: ["Millet Flour", "Desi Ghee", "Almonds", "Cashews", "Pistachios", "Jaggery", "Honey"],
    full_ingredients: "Millet Flour, Desi Ghee, Nuts (Almonds, Cashews, Pistachios), Jaggery, Honey, Cardamom, Saffron. Allergen info: Contains Nuts and Milk.",
    features: ["Made with Millets", "No Maida", "No Preservatives", "100% Vegetarian"],
    nutrition_facts: [
      { nutrient: "Net Weight", per100g: "200g Pack", dailyValue: "-" },
      { nutrient: "Shelf Life", per100g: "30 Days", dailyValue: "-" },
    ],
    benefits: ["Rich in nuts & ghee", "Millet goodness", "No refined flour (No Maida)", "100% Vegetarian"],
    net_weight: "200g Pack",
    shelf_life: "30 Days",
    is_active: true,
  },
  {
    slug: "kunafa",
    name: "Kunafa",
    tagline: "Traditional • Delicious • Premium",
    description: "Crispy golden traditional dessert made with millet flour, rich ghee, premium nuts (almonds, cashews, pistachios), jaggery, cardamom, and aromatic saffron.",
    price: 245,
    category: "sweets",
    image: kunafa,
    images: [kunafa],
    initial_stock: 5,
    sold_stock: 0,
    available_stock: 5,
    main_ingredients: ["Millet Flour", "Ghee", "Almonds", "Cashews", "Pistachios", "Jaggery", "Cardamom"],
    full_ingredients: "Millet Flour, Ghee, Nuts (Almonds, Cashews, Pistachios), Jaggery, Milk, Cardamom, Saffron. Allergen info: Contains Nuts and Milk.",
    features: ["Made with Millets", "No Maida", "No Preservatives", "100% Vegetarian"],
    nutrition_facts: [
      { nutrient: "Net Weight", per100g: "200g Pack", dailyValue: "-" },
      { nutrient: "Shelf Life", per100g: "15 Days", dailyValue: "-" },
    ],
    benefits: ["Authentic crispy texture", "Prepared with pure ghee", "Nutrient rich millet base"],
    net_weight: "200g Pack",
    shelf_life: "15 Days",
    is_active: true,
  },
  {
    slug: "almond-sticks",
    name: "Almond Sticks",
    tagline: "Crunchy & Delicious",
    description: "Mouth-watering crunchy snack sticks baked with real almonds, butter, and wholesome ingredients. Any time is snack time!",
    price: 310,
    category: "sticks",
    image: almondSticks,
    images: [almondSticks],
    initial_stock: 9,
    sold_stock: 4,
    available_stock: 5,
    main_ingredients: ["Wheat Flour", "Sugar", "Butter", "Almonds (12%)", "Milk Solids"],
    full_ingredients: "Wheat Flour, Sugar, Butter, Almonds (12%), Milk Solids, Raising Agents (E500ii, E503ii), Iodized Salt.",
    features: ["Made with Real Almonds", "No Maida", "No Preservatives", "100% Vegetarian"],
    nutrition_facts: [
      { nutrient: "Net Weight", per100g: "200g Jar", dailyValue: "-" },
      { nutrient: "Shelf Life", per100g: "6 Months", dailyValue: "-" },
    ],
    benefits: ["12% Real Almonds", "Crunchy & satisfying", "No Preservatives"],
    net_weight: "200g Jar",
    shelf_life: "6 Months",
    is_active: true,
  },
  {
    slug: "chocochips-sticks",
    name: "ChocoChips Sticks",
    tagline: "Crunchy & Delicious",
    description: "Crispy snack sticks studded with 13% rich choco chips and cocoa powder. Pure indulgence in every bite.",
    price: 310,
    category: "sticks",
    image: chocochipsSticks,
    images: [chocochipsSticks],
    initial_stock: 6,
    sold_stock: 1,
    available_stock: 5,
    main_ingredients: ["Wheat Flour", "Sugar", "Butter", "Choco Chips (13%)", "Cocoa Powder"],
    full_ingredients: "Wheat Flour, Sugar, Butter, Choco Chips (13%), Cocoa Powder, Milk Solids, Raising Agents (E500ii, E503ii), Iodized Salt.",
    features: ["Made with Millets", "No Maida", "No Preservatives", "13% Choco Chips"],
    nutrition_facts: [
      { nutrient: "Net Weight", per100g: "200g Jar", dailyValue: "-" },
      { nutrient: "Shelf Life", per100g: "6 Months", dailyValue: "-" },
    ],
    benefits: ["13% real chocolate chips", "Made with millets", "No Maida"],
    net_weight: "200g Jar",
    shelf_life: "6 Months",
    is_active: true,
  },
  {
    slug: "vanilla-chocolate-cookies",
    name: "Vanilla Chocolate Cookies",
    tagline: "Crunchy, Buttery & Delightfully Chocolatey",
    description: "Deliciously baked cookies combining fragrant vanilla extract with rich chocolate chips.",
    price: 310,
    category: "cookies",
    image: vanillaChocolateCookies,
    images: [vanillaChocolateCookies],
    initial_stock: 5,
    sold_stock: 0,
    available_stock: 5,
    main_ingredients: ["Wheat Flour", "Sugar", "Butter", "Chocolate Chips", "Vanilla Extract"],
    full_ingredients: "Wheat Flour, Sugar, Butter, Chocolate Chips, Vanilla Extract, Milk Solids, Raising Agents (E500ii, E503ii), Iodized Salt.",
    features: ["100% Vegetarian", "No Maida", "Trans Fat Free", "No Preservatives"],
    nutrition_facts: [
      { nutrient: "Net Weight", per100g: "250g Jar", dailyValue: "-" },
      { nutrient: "Shelf Life", per100g: "6 Months", dailyValue: "-" },
    ],
    benefits: ["Buttery & crunchy", "Real vanilla extract", "Trans fat free"],
    net_weight: "250g Jar",
    shelf_life: "6 Months",
    is_active: true,
  },
  {
    slug: "coffee-walnut-cookies",
    name: "Coffee Walnut Cookies",
    tagline: "Rich Coffee & Crunchy Walnut",
    description: "Artisan cookies infused with aromatic coffee and crunchy Californian walnuts.",
    price: 310,
    category: "cookies",
    image: coffeeWalnutCookies,
    images: [coffeeWalnutCookies],
    initial_stock: 5,
    sold_stock: 0,
    available_stock: 5,
    main_ingredients: ["Wheat Flour", "Sugar", "Butter", "Walnuts (10%)", "Pure Coffee Extract"],
    full_ingredients: "Wheat Flour, Butter, Brown Sugar, Walnuts (10%), Pure Coffee Extract, Milk Solids, Raising Agents, Salt.",
    features: ["Real Walnuts", "Pure Coffee", "No Maida", "100% Vegetarian"],
    nutrition_facts: [
      { nutrient: "Net Weight", per100g: "250g Jar", dailyValue: "-" },
      { nutrient: "Shelf Life", per100g: "6 Months", dailyValue: "-" },
    ],
    benefits: ["Californian walnuts", "Rich roasted coffee aroma", "No Maida"],
    net_weight: "250g Jar",
    shelf_life: "6 Months",
    is_active: true,
  },
  {
    slug: "jowaar-jaggery-cookies",
    name: "Jowaar Jaggery Cookies",
    tagline: "Wholesome Jowaar with Pure Jaggery",
    description: "Wholesome sorghum (jowar) cookies sweetened with pure organic jaggery. Zero refined sugar.",
    price: 310,
    category: "cookies",
    image: jowaarJaggeryCookies,
    images: [jowaarJaggeryCookies],
    initial_stock: 7,
    sold_stock: 1,
    available_stock: 6,
    main_ingredients: ["Jowar Flour", "Organic Jaggery", "Butter", "Cardamom", "Milk"],
    full_ingredients: "Jowar Flour (60%), Organic Jaggery (25%), Pure Butter, Milk Solids, Cardamom Powder, Rock Salt.",
    features: ["Zero Refined Sugar", "Millet Power", "No Maida", "100% Vegetarian"],
    nutrition_facts: [
      { nutrient: "Net Weight", per100g: "250g Jar", dailyValue: "-" },
      { nutrient: "Shelf Life", per100g: "6 Months", dailyValue: "-" },
    ],
    benefits: ["Zero refined sugar", "Rich in minerals", "No Maida"],
    net_weight: "250g Jar",
    shelf_life: "6 Months",
    is_active: true,
  },
  {
    slug: "multigrain-jaggery-cookies",
    name: "Multigrain Jaggery Cookies",
    tagline: "Goodness of Multigrains & Jaggery",
    description: "Nutritious blend of multi-millets and whole grains paired with unrefined jaggery.",
    price: 310,
    category: "cookies",
    image: multigrainJaggeryCookies,
    images: [multigrainJaggeryCookies],
    initial_stock: 5,
    sold_stock: 0,
    available_stock: 5,
    main_ingredients: ["Multigrain Flour (Ragi, Jowar, Bajra, Oats)", "Jaggery", "Butter", "Nuts"],
    full_ingredients: "Multigrain Flour Blend (Ragi, Jowar, Bajra, Oats) 55%, Jaggery 25%, Pure Butter, Milk Solids, Flax Seeds.",
    features: ["Multi-Millet Goodness", "Zero Refined Sugar", "Fiber Rich", "100% Vegetarian"],
    nutrition_facts: [
      { nutrient: "Net Weight", per100g: "250g Jar", dailyValue: "-" },
      { nutrient: "Shelf Life", per100g: "6 Months", dailyValue: "-" },
    ],
    benefits: ["Wholesome multigram blend", "Zero refined sugar", "High in dietary fiber"],
    net_weight: "250g Jar",
    shelf_life: "6 Months",
    is_active: true,
  },
  {
    slug: "bajra-jaggery-cookies",
    name: "Bajra Jaggery Cookies",
    tagline: "Nutritious Bajra & Pure Jaggery",
    description: "Traditional pearl millet (bajra) baked with organic jaggery for warm, rustic flavor.",
    price: 310,
    category: "cookies",
    image: bajraJaggeryCookies,
    images: [bajraJaggeryCookies],
    initial_stock: 11,
    sold_stock: 0,
    available_stock: 11,
    main_ingredients: ["Bajra Flour", "Organic Jaggery", "Butter", "Sesame Seeds"],
    full_ingredients: "Bajra (Pearl Millet) Flour 60%, Organic Jaggery 25%, Pure Butter, White Sesame Seeds, Rock Salt.",
    features: ["Iron Rich Bajra", "Organic Jaggery", "No Maida", "100% Vegetarian"],
    nutrition_facts: [
      { nutrient: "Net Weight", per100g: "250g Jar", dailyValue: "-" },
      { nutrient: "Shelf Life", per100g: "6 Months", dailyValue: "-" },
    ],
    benefits: ["Rich in iron & zinc", "Naturally gluten-conscious", "Zero refined sugar"],
    net_weight: "250g Jar",
    shelf_life: "6 Months",
    is_active: true,
  },
  {
    slug: "nachni-jaggery-cookies",
    name: "Nachni Jaggery Cookies",
    tagline: "Goodness of Millets & Pure Jaggery",
    description: "Calcium-rich finger millet (ragi/nachni) cookies with unrefined jaggery.",
    price: 310,
    category: "cookies",
    image: nachniJaggeryCookies,
    images: [nachniJaggeryCookies],
    initial_stock: 9,
    sold_stock: 0,
    available_stock: 9,
    main_ingredients: ["Ragi/Nachni Flour", "Organic Jaggery", "Desi Ghee", "Cardamom"],
    full_ingredients: "Nachni (Ragi) Flour 60%, Organic Jaggery 25%, Desi Ghee / Butter, Cardamom, Milk Solids.",
    features: ["Calcium Rich Ragi", "Zero Refined Sugar", "Superfood Millet", "100% Vegetarian"],
    nutrition_facts: [
      { nutrient: "Net Weight", per100g: "250g Jar", dailyValue: "-" },
      { nutrient: "Shelf Life", per100g: "6 Months", dailyValue: "-" },
    ],
    benefits: ["Loaded with natural calcium", "100% whole grain ragi", "Desi ghee aroma"],
    net_weight: "250g Jar",
    shelf_life: "6 Months",
    is_active: true,
  },
  {
    slug: "oats-sticks",
    name: "Oats Sticks",
    tagline: "Crunchy & Delicious",
    description: "Light and crispy snack sticks made with wholesome rolled oats and mild seasoning.",
    price: 310,
    category: "sticks",
    image: oatsSticks,
    images: [oatsSticks],
    initial_stock: 10,
    sold_stock: 0,
    available_stock: 10,
    main_ingredients: ["Rolled Oats Flour", "Wheat Flour", "Butter", "Chia Seeds", "Sea Salt"],
    full_ingredients: "Rolled Oats Flour 45%, Whole Wheat Flour, Pure Butter, Chia Seeds, Sea Salt, Natural Seasoning.",
    features: ["High Fiber Oats", "Crunchy & Crisp", "No Preservatives", "100% Vegetarian"],
    nutrition_facts: [
      { nutrient: "Net Weight", per100g: "200g Jar", dailyValue: "-" },
      { nutrient: "Shelf Life", per100g: "6 Months", dailyValue: "-" },
    ],
    benefits: ["Goodness of rolled oats", "Crispy snack anytime", "Chia seeds boost"],
    net_weight: "200g Jar",
    shelf_life: "6 Months",
    is_active: true,
  },
  {
    slug: "fomo-steel-bottle",
    name: "Food On The Move Bottle",
    tagline: "Premium Food-Grade Stainless Steel Bottle (750ml)",
    description: "Sleek, durable, double-walled food-grade stainless steel bottle with Food On The Move branding. Keep your drinks cool or hot wherever you travel.",
    price: 300,
    category: "accessories",
    image: fomoBottle,
    images: [fomoBottle],
    initial_stock: 50,
    sold_stock: 0,
    available_stock: 50,
    main_ingredients: ["100% Food-Grade Stainless Steel", "BPA-Free Silicone Seal", "Ergonomic Carrying Strap"],
    full_ingredients: "High grade 304 Stainless Steel body, non-toxic BPA free silicone lid ring, durable carrying strap.",
    features: ["Food Grade Steel", "BPA Free", "Eco Friendly", "Ergonomic Strap"],
    nutrition_facts: [
      { nutrient: "Capacity", per100g: "750 ml", dailyValue: "-" },
      { nutrient: "Material", per100g: "Stainless Steel 304", dailyValue: "-" },
    ],
    benefits: ["Reusable & eco-friendly", "Durable build", "Leakproof design"],
    net_weight: "750 ml",
    shelf_life: "Lifetime Reusable",
    is_active: true,
  },
  {
    slug: "hamper-classic",
    name: "Classic Gift Box",
    tagline: "Perfect for Gifting",
    description: "Curated gift box featuring signature roasted puffs and artisan cookies in festive packaging.",
    price: 600,
    category: "hampers",
    image: hamperClassic,
    images: [hamperClassic],
    initial_stock: 10,
    sold_stock: 0,
    available_stock: 10,
    moq: 5,
    is_hamper: true,
    main_ingredients: ["Assorted Roasted Puffs", "Artisan Millet Cookies", "Luxury Gift Box"],
    full_ingredients: "Contains Woh Corn Thi (70g), Yeh Jowaari Hai Deewani (70g), Double Chocolate Cookies (250g), packed in premium gift box.",
    features: ["Ready-to-Gift", "Assorted Flavors", "Corporate & Personal Gifting"],
    nutrition_facts: [],
    benefits: ["Hand-picked snacking assortment", "Premium gift packaging"],
    net_weight: "Approx 450g",
    shelf_life: "6 Months",
    is_active: true,
  },
  {
    slug: "hamper-fitness",
    name: "Fitness Gift Box",
    tagline: "Healthy & Tasty Gifting",
    description: "The ultimate wellness hamper packed with high-protein quinoa puffs, jowar puffs, and nutrient-dense millet cookies.",
    price: 900,
    category: "hampers",
    image: hamperFitness,
    images: [hamperFitness],
    initial_stock: 10,
    sold_stock: 0,
    available_stock: 10,
    moq: 5,
    is_hamper: true,
    main_ingredients: ["Quinoa Puffs", "Jowar Puffs", "Nachni Cookies", "Oats Sticks", "Fitness Gift Box"],
    full_ingredients: "Contains Quinoa se Quinoa Tak (70g), Yeh Jowaari Hai Deewani (70g), Nachni Jaggery Cookies (250g), Oats Sticks (200g).",
    features: ["High Protein & Fiber", "Zero Refined Sugar", "Non-Fried Goodness"],
    nutrition_facts: [],
    benefits: ["Guilt-free snacking collection", "Wholesome millets & grains"],
    net_weight: "Approx 650g",
    shelf_life: "6 Months",
    is_active: true,
  },
  {
    slug: "hamper-party",
    name: "Bollywood Party Hamper",
    tagline: "Ultimate Celebration Hamper",
    description: "Grand festive assortment featuring our full range of roasted puffs, sweets, cookies, and a commemorative FOMO Steel Bottle.",
    price: 1200,
    category: "hampers",
    image: hamperParty,
    images: [hamperParty],
    initial_stock: 10,
    sold_stock: 0,
    available_stock: 10,
    moq: 3,
    is_hamper: true,
    main_ingredients: ["All 4 Signature Puffs", "Millet Baklava / Kunafa", "Artisan Cookies", "Steel Bottle"],
    full_ingredients: "Full festive box containing corn, jowar, quinoa, multigrain puffs, cookies, sticks, and 750ml steel bottle.",
    features: ["Grand Celebration Pack", "Includes Steel Bottle", "Complete Product Range"],
    nutrition_facts: [],
    benefits: ["Everything in one luxury pack", "Free Steel Bottle included"],
    net_weight: "Approx 1.2kg",
    shelf_life: "6 Months",
    is_active: true,
  },
];

const LOCAL_PRODUCTS_KEY = "fomo_products_cache_v2";
const LOCAL_DELETED_KEY = "fomo_deleted_slugs_v2";

// In-memory state
let cachedProducts: Product[] = loadLocalProducts();
let isSupabaseOnline = false;

const listeners = new Set<(products: Product[]) => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn(cachedProducts));
  syncCatalogWithProducts(cachedProducts);
}

function loadLocalProducts(): Product[] {
  if (typeof window === "undefined") return DEFAULT_PRODUCTS;
  try {
    const rawDeleted = localStorage.getItem(LOCAL_DELETED_KEY);
    const deletedSet = new Set<string>(rawDeleted ? JSON.parse(rawDeleted) : []);

    const raw = localStorage.getItem(LOCAL_PRODUCTS_KEY);
    const map = new Map<string, Product>();

    // Seed with defaults (excluding deleted ones)
    DEFAULT_PRODUCTS.forEach((p) => {
      if (!deletedSet.has(p.slug)) {
        map.set(p.slug, { ...p });
      }
    });

    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        parsed.forEach((p: Product) => {
          if (p && p.slug && !deletedSet.has(p.slug)) {
            const existing = map.get(p.slug) || {};
            map.set(p.slug, {
              ...existing,
              ...p,
              main_ingredients: Array.isArray(p.main_ingredients) ? p.main_ingredients : existing.main_ingredients || [],
              features: Array.isArray(p.features) ? p.features : existing.features || [],
              nutrition_facts: Array.isArray(p.nutrition_facts) ? p.nutrition_facts : existing.nutrition_facts || [],
              benefits: Array.isArray(p.benefits) ? p.benefits : existing.benefits || [],
              images: Array.isArray(p.images) && p.images.length > 0 ? p.images : existing.images || (p.image ? [p.image] : []),
            } as Product);
          }
        });
      }
    }

    return Array.from(map.values());
  } catch (e) {
    console.warn("Failed to load local products cache:", e);
    return DEFAULT_PRODUCTS;
  }
}

function saveLocalProducts(products: Product[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_PRODUCTS_KEY, JSON.stringify(products));
  } catch (e) {
    console.warn("Failed to save local products cache:", e);
  }
}

function saveDeletedSlugs(deleted: Set<string>) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_DELETED_KEY, JSON.stringify(Array.from(deleted)));
  } catch (e) {
    console.warn("Failed to save deleted slugs:", e);
  }
}

/**
 * Keep the global CATALOG in catalog.ts synchronised with dynamic products
 */
export function syncCatalogWithProducts(products: Product[]) {
  const activeSlugs = new Set(products.map((p) => p.slug));
  for (const slug of Object.keys(CATALOG)) {
    if (!activeSlugs.has(slug)) {
      delete CATALOG[slug];
    }
  }

  // Add or update all current products in CATALOG
  products.forEach((p) => {
    CATALOG[p.slug] = {
      slug: p.slug,
      name: p.name,
      tagline: p.tagline,
      image: p.image || (p.images && p.images[0]) || "",
      price: Number(p.price) || 0,
      category: p.category as ProductCategory,
      moq: p.moq,
      isHamper: Boolean(p.is_hamper),
      isSoldOut: Boolean(p.is_sold_out || p.available_stock <= 0),
      stock: p.available_stock,
    };
  });
}

// Initial sync
syncCatalogWithProducts(cachedProducts);

/**
 * Fetch products from Supabase table `public.products`
 * with automatic fallback to local storage
 */
export async function fetchProducts(): Promise<Product[]> {
  try {
    const { data, error } = await supabase
      .from("products" as any)
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      isSupabaseOnline = true;
      const rawDeleted = typeof window !== "undefined" ? localStorage.getItem(LOCAL_DELETED_KEY) : null;
      const deletedSet = new Set<string>(rawDeleted ? JSON.parse(rawDeleted) : []);

      const map = new Map<string, Product>();

      // Base with defaults
      DEFAULT_PRODUCTS.forEach((p) => {
        if (!deletedSet.has(p.slug)) {
          map.set(p.slug, { ...p });
        }
      });

      // Overlay remote database
      data.forEach((row: any) => {
        if (!row.slug) return;
        if (row.is_deleted || deletedSet.has(row.slug)) {
          map.delete(row.slug);
          return;
        }

        const initialStock = Number(row.initial_stock ?? 50);
        const soldStock = Number(row.sold_stock ?? 0);
        const availStock = Math.max(0, initialStock - soldStock);

        let parsedImages: string[] = [];
        if (Array.isArray(row.images)) {
          parsedImages = row.images.filter((img: any) => typeof img === "string" && img.length > 0);
        } else if (typeof row.images === "string") {
          try {
            parsedImages = JSON.parse(row.images);
          } catch {}
        }
        if (parsedImages.length === 0 && row.main_image) {
          parsedImages = [row.main_image];
        }

        const existing = map.get(row.slug);

        map.set(row.slug, {
          slug: String(row.slug),
          name: String(row.name || existing?.name || row.slug),
          tagline: String(row.tagline || existing?.tagline || ""),
          description: String(row.description || existing?.description || ""),
          price: Number(row.price ?? existing?.price ?? 0),
          category: String(row.category || existing?.category || "puffs"),
          image: String(row.main_image || parsedImages[0] || existing?.image || ""),
          images: parsedImages.length > 0 ? parsedImages : existing?.images || [],
          initial_stock: initialStock,
          sold_stock: soldStock,
          available_stock: availStock,
          moq: row.moq ? Number(row.moq) : existing?.moq,
          is_hamper: Boolean(row.is_hamper ?? existing?.is_hamper),
          is_sold_out: Boolean(row.is_sold_out ?? (availStock <= 0)),
          is_active: row.is_active !== false,
          is_custom: Boolean(row.is_custom || !existing),
          main_ingredients: Array.isArray(row.main_ingredients)
            ? row.main_ingredients
            : existing?.main_ingredients || [],
          full_ingredients: String(row.full_ingredients || existing?.full_ingredients || ""),
          features: Array.isArray(row.features)
            ? row.features
            : existing?.features || [],
          nutrition_facts: Array.isArray(row.nutrition_facts)
            ? row.nutrition_facts
            : existing?.nutrition_facts || [],
          benefits: Array.isArray(row.benefits)
            ? row.benefits
            : existing?.benefits || [],
          net_weight: row.net_weight || existing?.net_weight,
          shelf_life: row.shelf_life || existing?.shelf_life,
          created_at: row.created_at,
          updated_at: row.updated_at,
        });
      });

      cachedProducts = Array.from(map.values()).filter((p) => p.is_active !== false);
      saveLocalProducts(cachedProducts);
      notifyListeners();
      return cachedProducts;
    }
  } catch (err) {
    console.warn("Supabase fetchProducts warning (using local fallback):", err);
  }

  // Fallback to local
  cachedProducts = loadLocalProducts();
  notifyListeners();
  return cachedProducts;
}

// Initial fetch & Realtime subscription
if (typeof window !== "undefined") {
  fetchProducts();

  supabase
    .channel("products_realtime_channel")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "products" },
      () => {
        void fetchProducts();
      }
    )
    .subscribe();
}

/**
 * Add a new SKU (Product)
 */
export async function addProduct(
  data: Partial<Product> & { name: string; price: number; category: string }
): Promise<{ success: boolean; product?: Product; error?: string }> {
  let slug = (data.slug || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (!slug) {
    slug = data.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }
  if (!slug) {
    slug = `sku-${Date.now()}`;
  }

  // Ensure unique slug
  if (cachedProducts.some((p) => p.slug === slug)) {
    slug = `${slug}-${Math.random().toString(36).substring(2, 6)}`;
  }

  const initialStock = Math.max(0, Number(data.initial_stock ?? 50));
  const images = Array.isArray(data.images) && data.images.length > 0 ? data.images : (data.image ? [data.image] : []);
  const mainImage = images[0] || data.image || "";

  const newProduct: Product = {
    slug,
    name: data.name.trim(),
    tagline: (data.tagline || "").trim(),
    description: (data.description || "").trim(),
    price: Math.max(0, Number(data.price) || 0),
    category: data.category || "puffs",
    image: mainImage,
    images,
    initial_stock: initialStock,
    sold_stock: 0,
    available_stock: initialStock,
    moq: data.moq ? Number(data.moq) : 1,
    is_hamper: Boolean(data.is_hamper),
    is_sold_out: initialStock <= 0,
    is_active: data.is_active !== false,
    is_custom: true,
    main_ingredients: Array.isArray(data.main_ingredients) ? data.main_ingredients : [],
    full_ingredients: data.full_ingredients || "",
    features: Array.isArray(data.features) ? data.features : ["100% Vegetarian", "Premium Quality"],
    nutrition_facts: Array.isArray(data.nutrition_facts) ? data.nutrition_facts : [],
    benefits: Array.isArray(data.benefits) ? data.benefits : [],
    net_weight: data.net_weight || "Standard Pack",
    shelf_life: data.shelf_life || "6 Months",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  // 1. Try insert into Supabase `products`
  try {
    const { error: prodErr } = await supabase.from("products" as any).insert({
      slug: newProduct.slug,
      name: newProduct.name,
      tagline: newProduct.tagline,
      description: newProduct.description,
      price: newProduct.price,
      category: newProduct.category,
      images: newProduct.images,
      main_image: newProduct.image,
      initial_stock: newProduct.initial_stock,
      sold_stock: 0,
      moq: newProduct.moq,
      is_hamper: newProduct.is_hamper,
      is_sold_out: newProduct.is_sold_out,
      is_active: newProduct.is_active,
      main_ingredients: newProduct.main_ingredients,
      full_ingredients: newProduct.full_ingredients,
      features: newProduct.features,
      nutrition_facts: newProduct.nutrition_facts,
      benefits: newProduct.benefits,
      net_weight: newProduct.net_weight,
      shelf_life: newProduct.shelf_life,
    });

    if (prodErr) {
      console.warn("Supabase products insert error (saved locally & in product_inventory):", prodErr.message);
    }
  } catch (err) {
    console.warn("Supabase products table not found or insert failed:", err);
  }

  // 2. Also register in Supabase `product_inventory` (which already exists and works)
  try {
    await supabase.from("product_inventory" as any).upsert({
      product_slug: newProduct.slug,
      initial_stock: newProduct.initial_stock,
      sold_stock: 0,
      price_inr: newProduct.price,
      images: newProduct.images,
    });
  } catch (invErr) {
    console.warn("Supabase product_inventory upsert notice:", invErr);
  }

  // 3. Update local state
  cachedProducts = [newProduct, ...cachedProducts.filter((p) => p.slug !== slug)];
  saveLocalProducts(cachedProducts);
  notifyListeners();

  return { success: true, product: newProduct };
}

/**
 * Update an existing SKU
 */
export async function updateProduct(
  slug: string,
  updates: Partial<Product>
): Promise<{ success: boolean; error?: string }> {
  const current = cachedProducts.find((p) => p.slug === slug);
  if (!current) return { success: false, error: "Product not found" };

  const updatedImages = updates.images !== undefined ? updates.images : current.images;
  const mainImage = updates.image || (updatedImages && updatedImages[0]) || current.image;

  const initialStock = updates.initial_stock !== undefined ? Math.max(0, Number(updates.initial_stock)) : current.initial_stock;
  const soldStock = updates.sold_stock !== undefined ? Math.max(0, Number(updates.sold_stock)) : current.sold_stock;
  const availableStock = updates.available_stock !== undefined ? Math.max(0, Number(updates.available_stock)) : Math.max(0, initialStock - soldStock);

  const updated: Product = {
    ...current,
    ...updates,
    image: mainImage,
    images: updatedImages,
    initial_stock: initialStock,
    sold_stock: soldStock,
    available_stock: availableStock,
    is_sold_out: availableStock <= 0,
    updated_at: new Date().toISOString(),
  };

  // Try Supabase `products` update
  try {
    const { error: prodErr } = await supabase
      .from("products" as any)
      .upsert({
        slug: updated.slug,
        name: updated.name,
        tagline: updated.tagline,
        description: updated.description,
        price: updated.price,
        category: updated.category,
        images: updated.images,
        main_image: updated.image,
        initial_stock: updated.initial_stock,
        sold_stock: updated.sold_stock,
        moq: updated.moq,
        is_hamper: updated.is_hamper,
        is_sold_out: updated.is_sold_out,
        is_active: updated.is_active,
        main_ingredients: updated.main_ingredients,
        full_ingredients: updated.full_ingredients,
        features: updated.features,
        nutrition_facts: updated.nutrition_facts,
        benefits: updated.benefits,
        net_weight: updated.net_weight,
        shelf_life: updated.shelf_life,
        updated_at: updated.updated_at,
      });

    if (prodErr) {
      console.warn("Supabase products update error:", prodErr);
    }
  } catch (err) {
    console.warn("Supabase products table update failed:", err);
  }

  // Also sync stock, price, images to Supabase `product_inventory`
  try {
    await supabase.from("product_inventory" as any).upsert({
      product_slug: updated.slug,
      initial_stock: updated.initial_stock,
      sold_stock: updated.sold_stock,
      price_inr: updated.price,
      images: updated.images,
    });
  } catch (invErr) {
    console.warn("Supabase product_inventory update notice:", invErr);
  }

  // Update in inventory local store too
  if (updates.price !== undefined) {
    void updateProductMRP(slug, updated.price);
  }
  if (updates.images !== undefined) {
    void updateProductImages(slug, updated.images);
  }

  cachedProducts = cachedProducts.map((p) => (p.slug === slug ? updated : p));
  saveLocalProducts(cachedProducts);
  notifyListeners();

  return { success: true };
}

/**
 * Remove / Delete an SKU
 */
export async function deleteProduct(slug: string): Promise<{ success: boolean; error?: string }> {
  // Mark in deleted slugs set
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(LOCAL_DELETED_KEY);
      const set = new Set<string>(raw ? JSON.parse(raw) : []);
      set.add(slug);
      saveDeletedSlugs(set);
    } catch {}
  }

  // Delete from Supabase `products`
  try {
    await supabase.from("products" as any).delete().eq("slug", slug);
  } catch (err) {
    console.warn("Supabase delete product error:", err);
  }

  // Delete from Supabase `product_inventory`
  try {
    await supabase.from("product_inventory" as any).delete().eq("product_slug", slug);
  } catch (err) {
    console.warn("Supabase delete product_inventory error:", err);
  }

  // Remove from CATALOG
  delete CATALOG[slug];

  // Update local memory
  cachedProducts = cachedProducts.filter((p) => p.slug !== slug);
  saveLocalProducts(cachedProducts);
  notifyListeners();

  return { success: true };
}

export function getAllProducts(): Product[] {
  return cachedProducts;
}

export function getProductBySlug(slug: string): Product | undefined {
  return cachedProducts.find((p) => p.slug === slug);
}

/**
 * Return rich product details for product page
 */
export function getProductDetails(slug: string): Product | null {
  const found = cachedProducts.find((p) => p.slug === slug);
  if (found) return found;

  const defaultMatch = DEFAULT_PRODUCTS.find((p) => p.slug === slug);
  if (defaultMatch) return defaultMatch;

  return null;
}

/**
 * React Hook for consuming products
 */
export function useProducts() {
  const [products, setProducts] = useState<Product[]>(() => cachedProducts);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const listener = (fresh: Product[]) => setProducts([...fresh]);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    const fresh = await fetchProducts();
    setProducts([...fresh]);
    setLoading(false);
  }, []);

  return {
    products,
    loading,
    refresh,
    addProduct,
    updateProduct,
    deleteProduct,
    getProduct: getProductBySlug,
    getProductDetails,
    isSupabaseOnline,
  };
}
