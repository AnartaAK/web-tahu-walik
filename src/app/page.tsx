import { SEED_PRODUCTS } from "@/lib/constants";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import StorefrontClient from "@/components/buyer/StorefrontClient";
import type { Product } from "@/types";

export const dynamic = "force-dynamic";

async function fetchInitialProducts(): Promise<Product[]> {
  const client = getSupabaseClient();
  if (!client) return SEED_PRODUCTS;

  try {
    const { data, error } = await client
      .from("products")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (error || !data || data.length === 0) {
      return SEED_PRODUCTS;
    }
    return data as Product[];
  } catch {
    return SEED_PRODUCTS;
  }
}

export default async function HomePage() {
  const products = await fetchInitialProducts();
  return (
    <StorefrontClient
      initialProducts={products}
      supabaseReady={isSupabaseConfigured()}
    />
  );
}
