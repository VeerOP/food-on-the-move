import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface ProductReview {
  id: string;
  product_slug: string;
  user_id?: string | null;
  user_name: string;
  user_username?: string;
  rating: number; // 1 to 5
  title?: string;
  comment: string;
  created_at: string;
}

const STORAGE_KEY = "fomo_organic_reviews_v1";

// In-memory caches to prevent repeated localStorage parses and 20+ parallel queries on card grids
let cachedLocalReviews: ProductReview[] | null = null;
let cachedRemoteReviews: ProductReview[] | null = null;
let inFlightReviewsFetch: Promise<ProductReview[]> | null = null;
let reviewsTableUnavailable = false;

function getLocalReviews(): ProductReview[] {
  if (cachedLocalReviews !== null) return cachedLocalReviews;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    cachedLocalReviews = raw ? JSON.parse(raw) : [];
  } catch {
    cachedLocalReviews = [];
  }
  return cachedLocalReviews!;
}

function saveLocalReviews(reviews: ProductReview[]) {
  cachedLocalReviews = reviews;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
  } catch (e) {
    console.error("Failed to save local reviews", e);
  }
}

// Global event bus so all components update immediately on new review
const REVIEW_UPDATED_EVENT = "fomo_reviews_updated";

function notifyReviewUpdated() {
  window.dispatchEvent(new CustomEvent(REVIEW_UPDATED_EVENT));
}

function mergeReviews(remote: ProductReview[], local: ProductReview[]): ProductReview[] {
  const combined = [...remote];
  const seen = new Set(combined.map((r) => r.id));
  for (const item of local) {
    if (!seen.has(item.id)) {
      combined.unshift(item);
      seen.add(item.id);
    }
  }
  return combined;
}

/**
 * Fetch all reviews once (deduped) so card grids never spam 20+ requests per page load.
 */
export async function fetchAllReviews(force = false): Promise<ProductReview[]> {
  const local = getLocalReviews();
  if (reviewsTableUnavailable) return local;
  if (cachedRemoteReviews !== null && !force) {
    return mergeReviews(cachedRemoteReviews, local);
  }
  if (inFlightReviewsFetch && !force) {
    return inFlightReviewsFetch;
  }

  const run = (async () => {
    try {
      const { data, error } = await supabase
        .from("product_reviews" as any)
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        if (error.code === "PGRST205" || error.message?.includes("product_reviews")) {
          reviewsTableUnavailable = true;
        }
        return local;
      }

      if (!data) return local;
      cachedRemoteReviews = data as unknown as ProductReview[];
      return mergeReviews(cachedRemoteReviews, local);
    } catch {
      return local;
    } finally {
      inFlightReviewsFetch = null;
    }
  })();

  inFlightReviewsFetch = run;
  return run;
}

/**
 * Fetch reviews for a specific product.
 * Uses the deduped shared reviews cache + LocalStorage fallback.
 */
export async function fetchReviewsForProduct(productSlug: string): Promise<ProductReview[]> {
  const all = await fetchAllReviews();
  return all.filter((r) => r.product_slug === productSlug);
}

/**
 * Submit an organic user review.
 */
export async function submitProductReview(reviewData: {
  product_slug: string;
  user_id?: string | null;
  user_name: string;
  user_username?: string;
  rating: number;
  title?: string;
  comment: string;
}): Promise<ProductReview> {
  const cleanName = reviewData.user_name.trim() || reviewData.user_username?.trim() || "Snacker";
  const cleanUsername = (
    reviewData.user_username?.trim() ||
    cleanName.toLowerCase().replace(/[^a-z0-9._-]+/g, "") ||
    "snacker"
  ).replace(/^@+/, "");

  const newReview: ProductReview = {
    id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `review_${Date.now()}`,
    product_slug: reviewData.product_slug,
    user_id: reviewData.user_id || null,
    user_name: cleanName,
    user_username: cleanUsername,
    rating: Math.max(1, Math.min(5, Math.round(reviewData.rating))),
    title: reviewData.title?.trim() || "",
    comment: reviewData.comment.trim(),
    created_at: new Date().toISOString(),
  };

  // Always save locally immediately for instant feedback
  const local = getLocalReviews();
  saveLocalReviews([newReview, ...local]);
  notifyReviewUpdated();

  // Also try to persist to Supabase if table is available
  if (!reviewsTableUnavailable) {
    try {
      const { error } = await supabase.from("product_reviews" as any).insert({
        id: newReview.id,
        product_slug: newReview.product_slug,
        user_id: newReview.user_id,
        user_name: newReview.user_name,
        rating: newReview.rating,
        title: newReview.title,
        comment: newReview.comment,
        created_at: newReview.created_at,
      });
      if (error && (error.code === "PGRST205" || error.message?.includes("product_reviews"))) {
        reviewsTableUnavailable = true;
      } else if (!error && cachedRemoteReviews) {
        cachedRemoteReviews = [newReview, ...cachedRemoteReviews];
      }
    } catch (err) {
      console.warn("Supabase review insert fallback to local:", err);
    }
  }

  return newReview;
}

export interface ReviewStats {
  averageRating: number;
  totalReviews: number;
  distribution: { [star: number]: number };
}

export function computeReviewStats(reviews: ProductReview[]): ReviewStats {
  if (!reviews || reviews.length === 0) {
    return {
      averageRating: 0,
      totalReviews: 0,
      distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    };
  }

  const distribution: { [star: number]: number } = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;

  reviews.forEach((r) => {
    const star = Math.max(1, Math.min(5, Math.round(r.rating)));
    distribution[star] = (distribution[star] || 0) + 1;
    sum += star;
  });

  const avg = Number((sum / reviews.length).toFixed(1));

  return {
    averageRating: avg,
    totalReviews: reviews.length,
    distribution,
  };
}

/**
 * React Hook for single product reviews and submission
 */
export function useProductReviews(productSlug?: string) {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);

  const loadReviews = useCallback(async () => {
    if (!productSlug) {
      setReviews([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const data = await fetchReviewsForProduct(productSlug);
    setReviews(data);
    setLoading(false);
  }, [productSlug]);

  useEffect(() => {
    loadReviews();

    const handler = () => {
      loadReviews();
    };

    window.addEventListener(REVIEW_UPDATED_EVENT, handler);
    return () => {
      window.removeEventListener(REVIEW_UPDATED_EVENT, handler);
    };
  }, [loadReviews]);

  const stats = computeReviewStats(reviews);

  const postReview = async (data: {
    user_name: string;
    user_username?: string;
    rating: number;
    title?: string;
    comment: string;
    user_id?: string | null;
  }) => {
    if (!productSlug) return;
    const created = await submitProductReview({
      ...data,
      product_slug: productSlug,
    });
    setReviews((prev) => [created, ...prev.filter((r) => r.id !== created.id)]);
    return created;
  };

  return {
    reviews,
    stats,
    loading,
    postReview,
    refresh: loadReviews,
  };
}

/**
 * React Hook to get real organic review stats for a given product (lightweight for cards)
 */
export function useProductStats(productSlug: string) {
  const [stats, setStats] = useState<{ average: number; count: number }>(() => {
    const local = getLocalReviews().filter((r) => r.product_slug === productSlug);
    const s = computeReviewStats(local);
    return { average: s.averageRating, count: s.totalReviews };
  });

  const calculate = useCallback(async () => {
    const items = await fetchReviewsForProduct(productSlug);
    const s = computeReviewStats(items);
    setStats({ average: s.averageRating, count: s.totalReviews });
  }, [productSlug]);

  useEffect(() => {
    calculate();

    const handler = () => {
      calculate();
    };

    window.addEventListener(REVIEW_UPDATED_EVENT, handler);
    return () => {
      window.removeEventListener(REVIEW_UPDATED_EVENT, handler);
    };
  }, [calculate]);

  return stats;
}
