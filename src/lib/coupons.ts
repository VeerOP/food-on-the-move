import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export type Coupon = {
  id: string;
  code: string;
  discount_percent: number; // e.g. 25, 35
  is_free_delivery: boolean; // true = free shipping, false = standard
  total_coupons: number; // e.g. 100
  available_coupons: number; // available quota
  used_count: number; // number of times redeemed
  min_order_amount: number; // e.g. 0
  is_active: boolean;
  description: string;
  allow_free_bottle: boolean; // true = free bottle also allowed if net order >= 1200
  created_at?: string;
  updated_at?: string;
};

export const INITIAL_COUPONS: Coupon[] = [
  {
    id: "coupon-save-25",
    code: "SAVE25",
    discount_percent: 25,
    is_free_delivery: false,
    total_coupons: 100,
    available_coupons: 100,
    used_count: 0,
    min_order_amount: 0,
    is_active: true,
    description: "25% OFF on your entire order (Standard delivery)",
    allow_free_bottle: true,
  },
  {
    id: "coupon-save-25-free",
    code: "SAVE25FREE",
    discount_percent: 25,
    is_free_delivery: true,
    total_coupons: 100,
    available_coupons: 100,
    used_count: 0,
    min_order_amount: 0,
    is_active: true,
    description: "25% OFF + FREE Delivery across India",
    allow_free_bottle: true,
  },
  {
    id: "coupon-save-35",
    code: "SAVE35",
    discount_percent: 35,
    is_free_delivery: false,
    total_coupons: 100,
    available_coupons: 100,
    used_count: 0,
    min_order_amount: 0,
    is_active: true,
    description: "35% OFF on your entire order (Standard delivery)",
    allow_free_bottle: false,
  },
  {
    id: "coupon-save-35-free",
    code: "SAVE35FREE",
    discount_percent: 35,
    is_free_delivery: true,
    total_coupons: 100,
    available_coupons: 100,
    used_count: 0,
    min_order_amount: 0,
    is_active: true,
    description: "35% OFF + FREE Delivery across India",
    allow_free_bottle: false,
  },
  {
    id: "coupon-fomo-25",
    code: "FOMO25",
    discount_percent: 25,
    is_free_delivery: false,
    total_coupons: 100,
    available_coupons: 100,
    used_count: 0,
    min_order_amount: 0,
    is_active: true,
    description: "25% OFF on Food On The Move treats",
    allow_free_bottle: true,
  },
  {
    id: "coupon-fomo-25-free",
    code: "FOMO25FREE",
    discount_percent: 25,
    is_free_delivery: true,
    total_coupons: 100,
    available_coupons: 100,
    used_count: 0,
    min_order_amount: 0,
    is_active: true,
    description: "25% OFF + FREE Delivery on your order",
    allow_free_bottle: true,
  },
  {
    id: "coupon-fomo-35",
    code: "FOMO35",
    discount_percent: 35,
    is_free_delivery: false,
    total_coupons: 100,
    available_coupons: 100,
    used_count: 0,
    min_order_amount: 0,
    is_active: true,
    description: "35% OFF on Food On The Move treats",
    allow_free_bottle: false,
  },
  {
    id: "coupon-fomo-35-free",
    code: "FOMO35FREE",
    discount_percent: 35,
    is_free_delivery: true,
    total_coupons: 100,
    available_coupons: 100,
    used_count: 0,
    min_order_amount: 0,
    is_active: true,
    description: "35% OFF + FREE Delivery on your order",
    allow_free_bottle: false,
  },
  {
    id: "coupon-fomo-20",
    code: "FOMO20",
    discount_percent: 20,
    is_free_delivery: false,
    total_coupons: 500,
    available_coupons: 500,
    used_count: 0,
    min_order_amount: 0,
    is_active: true,
    description: "Special 20% discount on order",
    allow_free_bottle: true,
  },
  {
    id: "coupon-delivery-on-us",
    code: "DELIVERYONUS",
    discount_percent: 0,
    is_free_delivery: true,
    total_coupons: 1000,
    available_coupons: 1000,
    used_count: 0,
    min_order_amount: 0,
    is_active: true,
    description: "Free ₹0 delivery fee coupon",
    allow_free_bottle: true,
  },
  {
    id: "coupon-free-bottle",
    code: "FREEBOTTLE",
    discount_percent: 0,
    is_free_delivery: true,
    total_coupons: 1000,
    available_coupons: 1000,
    used_count: 0,
    min_order_amount: 1200,
    is_active: true,
    description: "FREE Food On The Move Stainless Steel Bottle (Worth ₹300) + Free Delivery on orders ₹1,200+",
    allow_free_bottle: true,
  },
];

const LOCAL_STORAGE_KEY = "fomo_coupons_cache_v1";

// In-memory cache
let cachedCoupons: Coupon[] = loadLocalCoupons();
let isSupabaseOnline = false;

function loadLocalCoupons(): Coupon[] {
  if (typeof window === "undefined") return INITIAL_COUPONS;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Merge with initial defaults to ensure default 25% and 35% are always present
        const map = new Map<string, Coupon>();
        INITIAL_COUPONS.forEach((c) => map.set(c.code.toUpperCase(), c));
        parsed.forEach((c: Coupon) => {
          if (c && c.code) {
            const codeKey = c.code.toUpperCase();
            const def = map.get(codeKey);
            map.set(codeKey, {
              ...def,
              ...c,
              allow_free_bottle:
                c.allow_free_bottle !== undefined
                  ? c.allow_free_bottle
                  : def?.allow_free_bottle !== undefined
                  ? def.allow_free_bottle
                  : true,
            });
          }
        });
        return Array.from(map.values());
      }
    }
  } catch (e) {
    console.warn("Failed to load local coupons:", e);
  }
  return INITIAL_COUPONS;
}

function saveLocalCoupons(coupons: Coupon[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(coupons));
  } catch (e) {
    console.warn("Failed to save local coupons:", e);
  }
}

const listeners = new Set<(coupons: Coupon[]) => void>();
let inFlightCouponsFetch: Promise<Coupon[]> | null = null;
let lastLocalCouponWriteAt = 0;
let couponsRealtimeTimer: ReturnType<typeof setTimeout> | null = null;
let hasAllowFreeBottleColumn: boolean | null = null;

export function subscribeCoupons(fn: (coupons: Coupon[]) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function notifyListeners() {
  listeners.forEach((fn) => fn(cachedCoupons));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("fomo_free_bottle_changed"));
  }
}

// Fetch coupons from Supabase table, with automatic fallback and seed synchronization
export async function fetchCoupons(force = false): Promise<Coupon[]> {
  if (inFlightCouponsFetch && !force) {
    return inFlightCouponsFetch;
  }

  const run = (async () => {
    try {
      const { data, error } = await supabase
        .from("coupons" as any)
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(data)) {
        isSupabaseOnline = true;
        if (data.length === 0) {
          // If Supabase table exists but is empty, seed it with initial coupons
          try {
            const toInsert = INITIAL_COUPONS.map((c) => ({
              code: c.code.toUpperCase(),
              discount_percent: c.discount_percent,
              is_free_delivery: c.is_free_delivery,
              total_coupons: c.total_coupons,
              available_coupons: c.available_coupons,
              used_count: c.used_count,
              min_order_amount: c.min_order_amount,
              is_active: c.is_active,
              description: c.description,
            }));
            await supabase.from("coupons" as any).insert(toInsert);
          } catch (seedErr) {
            console.warn("Could not auto-seed coupons into Supabase:", seedErr);
          }
          cachedCoupons = INITIAL_COUPONS;
        } else {
          hasAllowFreeBottleColumn = Object.prototype.hasOwnProperty.call(data[0], "allow_free_bottle");
          const mapped: Coupon[] = data.map((row: any) => {
            const codeKey = String(row.code || "").toUpperCase();
            const existingLocal = cachedCoupons.find((c) => c.code.toUpperCase() === codeKey);
            const initialMatch = INITIAL_COUPONS.find((c) => c.code.toUpperCase() === codeKey);

            let allowFreeBottle = true;
            if (row.allow_free_bottle !== undefined && row.allow_free_bottle !== null) {
              allowFreeBottle = Boolean(row.allow_free_bottle);
            } else if (existingLocal && existingLocal.allow_free_bottle !== undefined) {
              allowFreeBottle = existingLocal.allow_free_bottle;
            } else if (initialMatch && initialMatch.allow_free_bottle !== undefined) {
              allowFreeBottle = initialMatch.allow_free_bottle;
            }

            return {
              id: String(row.id),
              code: codeKey,
              discount_percent: Number(row.discount_percent || 0),
              is_free_delivery: Boolean(row.is_free_delivery),
              total_coupons: Number(row.total_coupons || 0),
              available_coupons: Number(row.available_coupons ?? row.total_coupons ?? 0),
              used_count: Number(row.used_count || 0),
              min_order_amount: Number(row.min_order_amount || 0),
              is_active: row.is_active !== false,
              description: row.description || "",
              allow_free_bottle: allowFreeBottle,
              created_at: row.created_at,
              updated_at: row.updated_at,
            };
          });
          cachedCoupons = mapped;
          const bottle = mapped.find((c) => c.code?.toUpperCase() === "FREEBOTTLE");
          if (bottle && typeof window !== "undefined") {
            localStorage.setItem("fomo_free_bottle_enabled", String(bottle.is_active));
          }
        }
        saveLocalCoupons(cachedCoupons);
        notifyListeners();
        return cachedCoupons;
      }
    } catch (err) {
      console.warn("Supabase fetchCoupons warning (using local fallback):", err);
    }

    // Fallback to local storage
    cachedCoupons = loadLocalCoupons();
    notifyListeners();
    return cachedCoupons;
  })();

  inFlightCouponsFetch = run;
  try {
    return await run;
  } finally {
    inFlightCouponsFetch = null;
  }
}

// Initial fetch & debounced realtime subscription
if (typeof window !== "undefined") {
  void fetchCoupons();

  supabase
    .channel("coupons_realtime_channel")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "coupons" },
      () => {
        if (Date.now() - lastLocalCouponWriteAt < 1500) return;
        if (couponsRealtimeTimer) clearTimeout(couponsRealtimeTimer);
        couponsRealtimeTimer = setTimeout(() => {
          void fetchCoupons(true);
        }, 250);
      }
    )
    .subscribe();
}

export function getAllCoupons(): Coupon[] {
  return cachedCoupons;
}

export function getCouponByCode(code: string): Coupon | undefined {
  const norm = (code || "").trim().toUpperCase();
  return cachedCoupons.find((c) => c.code.toUpperCase() === norm);
}

export type CouponValidationResult = {
  valid: boolean;
  error?: string;
  coupon?: Coupon;
  discount: number;
  isFreeDelivery: boolean;
};

export function validateCoupon(
  code: string,
  subtotal: number,
  context?: { pincode?: string; address?: string }
): CouponValidationResult {
  const norm = (code || "").trim().toUpperCase();
  if (!norm) {
    return { valid: false, error: "Please enter a coupon code.", discount: 0, isFreeDelivery: false };
  }

  const coupon = getCouponByCode(norm);
  if (!coupon) {
    return { valid: false, error: `Invalid coupon code: "${norm}"`, discount: 0, isFreeDelivery: false };
  }

  if (!coupon.is_active) {
    return { valid: false, error: `Coupon ${norm} is no longer active.`, discount: 0, isFreeDelivery: false };
  }

  if (coupon.available_coupons <= 0) {
    return {
      valid: false,
      error: `Sorry, coupon ${norm} has reached its maximum usage quota. No coupons remaining.`,
      discount: 0,
      isFreeDelivery: false,
    };
  }

  if (coupon.min_order_amount > 0 && subtotal < coupon.min_order_amount) {
    return {
      valid: false,
      error: `Coupon ${norm} requires a minimum order amount of ₹${coupon.min_order_amount.toFixed(2)}.`,
      discount: 0,
      isFreeDelivery: false,
    };
  }

  // Location-specific validation for DELIVERYONUS legacy coupon
  if (norm === "DELIVERYONUS") {
    // subtotal thresholds
    if (subtotal >= 2000) {
      return {
        valid: false,
        error: "DELIVERYONUS is only applicable for orders under ₹2,000. Your order already qualifies for free delivery!",
        discount: 0,
        isFreeDelivery: false,
      };
    }
  }

  const discount = Math.round(subtotal * (coupon.discount_percent / 100));

  return {
    valid: true,
    coupon,
    discount,
    isFreeDelivery: coupon.is_free_delivery,
  };
}

export type CouponRedemption = {
  id: string;
  coupon_code: string;
  order_id: string;
  user_id: string | null;
  account_name: string;
  account_email: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  pincode: string | null;
  discount_inr: number;
  subtotal_inr: number;
  total_inr: number;
  order_status: string;
  redeemed_at: string;
  items: {
    product_name: string;
    quantity: number;
    line_total_inr: number;
    variant?: string;
    pack_items?: string[];
  }[];
};

const LOCAL_REDEMPTIONS_KEY = "fomo_coupon_redemptions_v1";

function loadLocalRedemptions(): CouponRedemption[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_REDEMPTIONS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalRedemption(entry: CouponRedemption) {
  if (typeof window === "undefined") return;
  try {
    const current = loadLocalRedemptions();
    const deduped = [
      entry,
      ...current.filter(
        (r) =>
          !(
            r.order_id === entry.order_id &&
            r.coupon_code.toUpperCase() === entry.coupon_code.toUpperCase()
          )
      ),
    ].slice(0, 200);
    localStorage.setItem(LOCAL_REDEMPTIONS_KEY, JSON.stringify(deduped));
  } catch (e) {
    console.warn("Failed to save local coupon redemption:", e);
  }
}

export async function fetchCouponRedemptions(): Promise<CouponRedemption[]> {
  const resultMap = new Map<string, CouponRedemption>();

  // 1. Authoritative source: paid/confirmed orders with coupon_code + user profiles
  try {
    const { data: ordersData, error: ordersErr } = await supabase
      .from("orders")
      .select(
        "id, user_id, coupon_code, discount_inr, subtotal_inr, total_inr, status, customer_name, customer_phone, customer_email, delivery_address, pincode, created_at, order_items(product_name, quantity, line_total_inr, variant, pack_items)"
      )
      .not("coupon_code", "is", null)
      .neq("status", "pending_payment")
      .order("created_at", { ascending: false });

    if (!ordersErr && Array.isArray(ordersData)) {
      const userIds = Array.from(
        new Set(ordersData.map((o: any) => o.user_id).filter(Boolean))
      );

      const profileMap = new Map<string, { display_name?: string | null; email?: string | null }>();
      if (userIds.length > 0) {
        try {
          const { data: profilesData } = await supabase
            .from("profiles")
            .select("id, display_name, email")
            .in("id", userIds);
          if (Array.isArray(profilesData)) {
            profilesData.forEach((p: any) => {
              profileMap.set(p.id, { display_name: p.display_name, email: p.email });
            });
          }
        } catch (profileErr) {
          console.warn("Failed to fetch profiles for coupon redemptions:", profileErr);
        }
      }

      ordersData.forEach((o: any) => {
        const code = String(o.coupon_code || "").trim().toUpperCase();
        if (!code) return;
        const prof = o.user_id ? profileMap.get(o.user_id) : undefined;
        const accountEmail = prof?.email || o.customer_email || "";
        const accountName =
          (prof?.display_name && prof.display_name !== accountEmail ? prof.display_name : null) ||
          o.customer_name ||
          (accountEmail ? accountEmail.split("@")[0] : "Customer");

        const key = `${code}:${o.id}`;
        resultMap.set(key, {
          id: o.id,
          coupon_code: code,
          order_id: o.id,
          user_id: o.user_id || null,
          account_name: accountName,
          account_email: accountEmail,
          customer_name: o.customer_name || accountName,
          customer_phone: o.customer_phone || "",
          delivery_address: o.delivery_address || "",
          pincode: o.pincode || null,
          discount_inr: Number(o.discount_inr || 0),
          subtotal_inr: Number(o.subtotal_inr || 0),
          total_inr: Number(o.total_inr || 0),
          order_status: o.status || "paid",
          redeemed_at: o.created_at,
          items: Array.isArray(o.order_items)
            ? o.order_items.map((it: any) => ({
                product_name: it.product_name,
                quantity: Number(it.quantity || 1),
                line_total_inr: Number(it.line_total_inr || 0),
                variant: it.variant,
                pack_items: Array.isArray(it.pack_items) ? it.pack_items : [],
              }))
            : [],
        });
      });
    }
  } catch (err) {
    console.warn("Failed to load coupon redemptions from orders:", err);
  }

  // 2. Also merge optional coupon_redemptions table if it exists
  try {
    const { data: redemptionsData, error: redErr } = await supabase
      .from("coupon_redemptions" as any)
      .select("*")
      .order("redeemed_at", { ascending: false });

    if (!redErr && Array.isArray(redemptionsData)) {
      redemptionsData.forEach((r: any) => {
        const code = String(r.coupon_code || "").trim().toUpperCase();
        if (!code) return;
        const key = `${code}:${r.order_id || r.id}`;
        if (!resultMap.has(key)) {
          resultMap.set(key, {
            id: String(r.id),
            coupon_code: code,
            order_id: String(r.order_id || r.id),
            user_id: r.user_id || null,
            account_name: r.account_name || r.customer_name || "Customer",
            account_email: r.account_email || "",
            customer_name: r.customer_name || r.account_name || "Customer",
            customer_phone: r.customer_phone || "",
            delivery_address: r.delivery_address || "",
            pincode: r.pincode || null,
            discount_inr: Number(r.discount_inr || 0),
            subtotal_inr: Number(r.subtotal_inr || 0),
            total_inr: Number(r.total_inr || 0),
            order_status: r.order_status || "paid",
            redeemed_at: r.redeemed_at || r.created_at,
            items: Array.isArray(r.items) ? r.items : [],
          });
        }
      });
    }
  } catch (redErr) {
    console.warn("coupon_redemptions table lookup skipped:", redErr);
  }

  // 3. Merge local fallback cache
  loadLocalRedemptions().forEach((local) => {
    const code = (local.coupon_code || "").trim().toUpperCase();
    const key = `${code}:${local.order_id || local.id}`;
    if (!resultMap.has(key)) {
      resultMap.set(key, { ...local, coupon_code: code });
    }
  });

  return Array.from(resultMap.values()).sort(
    (a, b) => new Date(b.redeemed_at).getTime() - new Date(a.redeemed_at).getTime()
  );
}

/**
 * Decrement coupon availability & increment usage count when an order is paid.
 * Uses atomic PostgreSQL stored procedure first to prevent race conditions across concurrent customer payments.
 */
export async function redeemCoupon(
  code: string,
  metadata?: {
    orderId?: string;
    userId?: string | null;
    accountName?: string;
    accountEmail?: string;
    customerName?: string;
    customerPhone?: string;
    deliveryAddress?: string;
    pincode?: string | null;
    discountInr?: number;
    subtotalInr?: number;
    totalInr?: number;
    items?: CouponRedemption["items"];
  }
): Promise<{ success: boolean; availableLeft?: number; error?: string }> {
  const norm = (code || "").trim().toUpperCase();
  if (!norm) return { success: false, error: "No coupon code provided" };

  const recordRedemptionMetadata = async () => {
    if (!metadata) return;
    const entry: CouponRedemption = {
      id: metadata.orderId || `red-${Date.now()}`,
      coupon_code: norm,
      order_id: metadata.orderId || `ord-${Date.now()}`,
      user_id: metadata.userId || null,
      account_name: metadata.accountName || metadata.customerName || "Customer",
      account_email: metadata.accountEmail || "",
      customer_name: metadata.customerName || metadata.accountName || "Customer",
      customer_phone: metadata.customerPhone || "",
      delivery_address: metadata.deliveryAddress || "",
      pincode: metadata.pincode || null,
      discount_inr: Number(metadata.discountInr || 0),
      subtotal_inr: Number(metadata.subtotalInr || 0),
      total_inr: Number(metadata.totalInr || 0),
      order_status: "paid",
      redeemed_at: new Date().toISOString(),
      items: metadata.items || [],
    };
    saveLocalRedemption(entry);
    try {
      await supabase.from("coupon_redemptions" as any).insert({
        coupon_code: entry.coupon_code,
        order_id: metadata.orderId || null,
        user_id: entry.user_id,
        account_name: entry.account_name,
        account_email: entry.account_email,
        customer_name: entry.customer_name,
        customer_phone: entry.customer_phone,
        delivery_address: entry.delivery_address,
        pincode: entry.pincode,
        discount_inr: entry.discount_inr,
        subtotal_inr: entry.subtotal_inr,
        total_inr: entry.total_inr,
        order_status: "paid",
        redeemed_at: entry.redeemed_at,
      });
    } catch (redErr) {
    console.warn("coupon_redemptions table lookup skipped:", redErr);
  }
  };

  // 1. Try atomic PostgreSQL RPC function first (concurrency safe)
  try {
    const { data: rpcData, error: rpcErr } = await supabase.rpc("redeem_coupon" as any, { p_code: norm });
    if (!rpcErr && rpcData && typeof rpcData === "object") {
      const typed = rpcData as { success: boolean; available_coupons?: number; used_count?: number; error?: string };
      if (typed.success && typeof typed.available_coupons === "number") {
        const nextAvailable = typed.available_coupons;
        const nextUsed = typed.used_count ?? 1;
        cachedCoupons = cachedCoupons.map((c) =>
          c.code.toUpperCase() === norm
            ? { ...c, available_coupons: nextAvailable, used_count: nextUsed, updated_at: new Date().toISOString() }
            : c
        );
        saveLocalCoupons(cachedCoupons);
        await recordRedemptionMetadata();
        notifyListeners();
        return { success: true, availableLeft: nextAvailable };
      } else if (typed.error) {
        return { success: false, error: typed.error };
      }
    }
  } catch (rpcEx) {
    // If RPC function is not yet installed in Supabase, fall back to table update
  }

  const coupon = getCouponByCode(norm);
  if (!coupon) return { success: false, error: "Coupon not found" };

  const newAvailable = Math.max(0, coupon.available_coupons - 1);
  const newUsed = coupon.used_count + 1;

  // 2. Direct table update fallback
  try {
    const { error } = await supabase
      .from("coupons" as any)
      .update({
        available_coupons: newAvailable,
        used_count: newUsed,
        updated_at: new Date().toISOString(),
      })
      .ilike("code", norm);

    if (error) {
      console.warn("Supabase coupon update error:", error);
    }
  } catch (err) {
    console.warn("Supabase coupon update failed:", err);
  }

  // 3. Update local state & storage immediately
  cachedCoupons = cachedCoupons.map((c) =>
    c.code.toUpperCase() === norm
      ? { ...c, available_coupons: newAvailable, used_count: newUsed, updated_at: new Date().toISOString() }
      : c
  );
  saveLocalCoupons(cachedCoupons);
  await recordRedemptionMetadata();
  notifyListeners();

  return { success: true, availableLeft: newAvailable };
}

/**
 * Add a new coupon (Admin)
 */
export async function addCoupon(
  data: Omit<Coupon, "id" | "used_count" | "created_at" | "updated_at">
): Promise<{ success: boolean; coupon?: Coupon; error?: string }> {
  const norm = data.code.trim().toUpperCase();
  if (!norm) return { success: false, error: "Coupon code is required" };

  if (getCouponByCode(norm)) {
    return { success: false, error: `Coupon code "${norm}" already exists` };
  }

  const id = `coupon-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const newCoupon: Coupon = {
    id,
    code: norm,
    discount_percent: Math.min(100, Math.max(0, Number(data.discount_percent) || 0)),
    is_free_delivery: Boolean(data.is_free_delivery),
    total_coupons: Math.max(0, Number(data.total_coupons) || 0),
    available_coupons: Math.max(0, Number(data.available_coupons ?? data.total_coupons ?? 0)),
    used_count: 0,
    min_order_amount: Math.max(0, Number(data.min_order_amount) || 0),
    is_active: data.is_active !== false,
    description: data.description?.trim() || "",
    allow_free_bottle: data.allow_free_bottle !== false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  lastLocalCouponWriteAt = Date.now();

  // Optimistic local update for zero-lag UI
  cachedCoupons = [newCoupon, ...cachedCoupons];
  saveLocalCoupons(cachedCoupons);
  notifyListeners();

  // Persist to Supabase
  try {
    const insertPayload: Record<string, any> = {
      code: newCoupon.code,
      discount_percent: newCoupon.discount_percent,
      is_free_delivery: newCoupon.is_free_delivery,
      total_coupons: newCoupon.total_coupons,
      available_coupons: newCoupon.available_coupons,
      used_count: 0,
      min_order_amount: newCoupon.min_order_amount,
      is_active: newCoupon.is_active,
      description: newCoupon.description,
    };
    if (hasAllowFreeBottleColumn !== false) {
      insertPayload.allow_free_bottle = newCoupon.allow_free_bottle;
    }

    let { data: inserted, error } = await supabase
      .from("coupons" as any)
      .insert(insertPayload)
      .select("id")
      .single();

    if (error && (error.code === "PGRST204" || error.message?.includes("allow_free_bottle"))) {
      hasAllowFreeBottleColumn = false;
      delete insertPayload.allow_free_bottle;
      const retry = await supabase
        .from("coupons" as any)
        .insert(insertPayload)
        .select("id")
        .single();
      inserted = retry.data;
      error = retry.error;
    }

    if (!error && inserted?.id) {
      const realId = String(inserted.id);
      newCoupon.id = realId;
      cachedCoupons = cachedCoupons.map((c) => (c.id === id ? { ...c, id: realId } : c));
      saveLocalCoupons(cachedCoupons);
      notifyListeners();
    }
  } catch (err) {
    console.warn("Supabase coupon insert failed (saved locally):", err);
  }

  return { success: true, coupon: newCoupon };
}

/**
 * Update an existing coupon (Admin)
 */
export async function updateCoupon(
  id: string,
  updates: Partial<Omit<Coupon, "id">>
): Promise<{ success: boolean; error?: string }> {
  const current = cachedCoupons.find((c) => c.id === id);
  if (!current) return { success: false, error: "Coupon not found" };

  if (updates.code) {
    const norm = updates.code.trim().toUpperCase();
    const conflict = cachedCoupons.find((c) => c.id !== id && c.code.toUpperCase() === norm);
    if (conflict) {
      return { success: false, error: `Coupon code "${norm}" is already taken by another coupon` };
    }
    updates.code = norm;
  }

  const updated: Coupon = {
    ...current,
    ...updates,
    updated_at: new Date().toISOString(),
  };

  lastLocalCouponWriteAt = Date.now();

  // Optimistic local update for instant responsiveness
  cachedCoupons = cachedCoupons.map((c) => (c.id === id ? updated : c));
  if (updated.code.toUpperCase() === "FREEBOTTLE" && typeof window !== "undefined") {
    localStorage.setItem("fomo_free_bottle_enabled", String(updated.is_active));
  }
  saveLocalCoupons(cachedCoupons);
  notifyListeners();

  // Persist to Supabase
  try {
    const updatePayload: Record<string, any> = {
      code: updated.code,
      discount_percent: updated.discount_percent,
      is_free_delivery: updated.is_free_delivery,
      total_coupons: updated.total_coupons,
      available_coupons: updated.available_coupons,
      used_count: updated.used_count,
      min_order_amount: updated.min_order_amount,
      is_active: updated.is_active,
      description: updated.description,
      updated_at: updated.updated_at,
    };
    if (hasAllowFreeBottleColumn !== false) {
      updatePayload.allow_free_bottle = updated.allow_free_bottle;
    }

    let { error } = await supabase
      .from("coupons" as any)
      .update(updatePayload)
      .eq("id", id);

    if (error && (error.code === "PGRST204" || error.message?.includes("allow_free_bottle"))) {
      hasAllowFreeBottleColumn = false;
      delete updatePayload.allow_free_bottle;
      const retry = await supabase
        .from("coupons" as any)
        .update(updatePayload)
        .eq("id", id);
      error = retry.error;
    }

    if (error) {
      console.warn("Supabase coupon update error:", error);
    }
  } catch (err) {
    console.warn("Supabase coupon update failed:", err);
  }

  return { success: true };
}

/**
 * Manually modify available coupons count (Admin)
 */
export async function updateAvailableCount(
  id: string,
  newAvailable: number
): Promise<{ success: boolean; error?: string }> {
  const target = Math.max(0, Math.round(newAvailable));
  return updateCoupon(id, { available_coupons: target });
}

/**
 * Delete a coupon (Admin)
 */
export async function deleteCoupon(id: string): Promise<{ success: boolean; error?: string }> {
  lastLocalCouponWriteAt = Date.now();
  cachedCoupons = cachedCoupons.filter((c) => c.id !== id);
  saveLocalCoupons(cachedCoupons);
  notifyListeners();

  try {
    const { error } = await supabase.from("coupons" as any).delete().eq("id", id);
    if (error) {
      console.warn("Supabase delete coupon error:", error);
    }
  } catch (err) {
    console.warn("Supabase delete coupon failed:", err);
  }

  return { success: true };
}

export async function toggleCouponFreeBottleAllowance(
  id: string,
  allowed: boolean
): Promise<{ success: boolean; error?: string }> {
  return updateCoupon(id, { allow_free_bottle: allowed });
}

/**
 * Check if the Free Bottle Offer / Coupon is currently active
 */
export function isFreeBottleActive(): boolean {
  const bottleCoupon = getCouponByCode("FREEBOTTLE");
  if (bottleCoupon) {
    return Boolean(bottleCoupon.is_active);
  }
  if (typeof window !== "undefined") {
    const saved = localStorage.getItem("fomo_free_bottle_enabled");
    if (saved !== null) {
      return saved === "true";
    }
  }
  return true;
}

/**
 * Enable or Disable the Free Bottle Offer & Coupon
 */
export async function setFreeBottleOfferActive(active: boolean): Promise<boolean> {
  if (typeof window !== "undefined") {
    localStorage.setItem("fomo_free_bottle_enabled", String(active));
  }
  const bottleCoupon = getCouponByCode("FREEBOTTLE");
  if (bottleCoupon) {
    const res = await updateCoupon(bottleCoupon.id, { is_active: active });
    return res.success;
  }
  notifyListeners();
  return true;
}

/**
 * React Hook for component consumption
 */
export function useCoupons() {
  const [coupons, setCoupons] = useState<Coupon[]>(() => cachedCoupons);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const listener = (fresh: Coupon[]) => setCoupons([...fresh]);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    const fresh = await fetchCoupons();
    setCoupons([...fresh]);
    setLoading(false);
  }, []);

  const freeBottleCoupon = coupons.find((c) => c.code.toUpperCase() === "FREEBOTTLE");
  const isFreeBottle = freeBottleCoupon ? freeBottleCoupon.is_active : isFreeBottleActive();

  const toggleFreeBottleOffer = useCallback(async (active: boolean) => {
    return setFreeBottleOfferActive(active);
  }, []);

  const toggleCouponBottleAllowance = useCallback(async (id: string, allowed: boolean) => {
    return toggleCouponFreeBottleAllowance(id, allowed);
  }, []);

  return {
    coupons,
    loading,
    refresh,
    addCoupon,
    updateCoupon,
    updateAvailableCount,
    deleteCoupon,
    getCouponByCode,
    validateCoupon,
    redeemCoupon,
    isSupabaseOnline,
    isFreeBottleActive: isFreeBottle,
    toggleFreeBottleOffer,
    toggleCouponBottleAllowance,
  };
}
