import { NextResponse } from "next/server";
import { validateSession, unauthorizedResponse } from "@/lib/session";
import { fetchAllProducts, fetchOrders } from "@/lib/shopify-graphql";
import { calculateMargins } from "@/lib/margin-calculator";
import { getSupabase } from "@/lib/supabase";

const FREE_PRODUCT_LIMIT = 10;

export async function GET(request) {
  const { authenticated, shop } = await validateSession(request);
  if (!authenticated) return unauthorizedResponse();

  const { searchParams } = new URL(request.url);
  const period = searchParams.get("period") || "30d";
  const daysBack = period === "90d" ? 90 : 30;

  try {
    // Fetch products, orders, and costs in parallel
    const supabase = getSupabase();
    const [products, orders, costsResult] = await Promise.all([
      fetchAllProducts(shop.shop_domain, shop.access_token),
      fetchOrders(shop.shop_domain, shop.access_token, daysBack),
      supabase
        .from("product_costs")
        .select("*")
        .eq("shop_id", shop.id),
    ]);

    const productCosts = costsResult.data || [];
    const margins = calculateMargins(products, orders, productCosts);

    // Apply free plan limit
    const isPro = shop.plan === "pro";
    const limitedMargins = isPro
      ? margins
      : margins.slice(0, FREE_PRODUCT_LIMIT);

    return NextResponse.json({
      margins: limitedMargins,
      totalProducts: margins.length,
      isLimited: !isPro && margins.length > FREE_PRODUCT_LIMIT,
      plan: shop.plan,
      period,
    });
  } catch (error) {
    console.error("Error calculating margins:", error);
    return NextResponse.json(
      { error: "Failed to calculate margins" },
      { status: 500 }
    );
  }
}
