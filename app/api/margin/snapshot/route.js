import { NextResponse } from "next/server";
import { validateSession, unauthorizedResponse } from "@/lib/session";
import { fetchAllProducts, fetchOrders } from "@/lib/shopify-graphql";
import { calculateMargins } from "@/lib/margin-calculator";
import { getSupabase } from "@/lib/supabase";

export async function POST(request) {
  const { authenticated, shop } = await validateSession(request);
  if (!authenticated) return unauthorizedResponse();

  if (shop.plan !== "pro") {
    return NextResponse.json(
      { error: "Margin history requires Pro plan" },
      { status: 403 }
    );
  }

  const body = await request.json();
  const period = body.period || "30d";
  const daysBack = period === "90d" ? 90 : 30;

  try {
    const supabase = getSupabase();
    const [products, orders, costsResult] = await Promise.all([
      fetchAllProducts(shop.shop_domain, shop.access_token),
      fetchOrders(shop.shop_domain, shop.access_token, daysBack),
      supabase.from("product_costs").select("*").eq("shop_id", shop.id),
    ]);

    const productCosts = costsResult.data || [];
    const margins = calculateMargins(products, orders, productCosts);

    // Insert snapshots
    const snapshots = margins.map((m) => ({
      shop_id: shop.id,
      shopify_product_id: m.productId,
      product_title: m.title,
      period,
      total_revenue: m.totalRevenue,
      total_units: m.totalUnits,
      avg_cogs: m.avgCogs,
      shipping_cost_estimate: m.shippingCostEstimate,
      gross_profit: m.grossProfit,
      margin_percent: m.marginPercent,
      snapped_at: new Date().toISOString(),
    }));

    const { error } = await supabase
      .from("margin_snapshots")
      .insert(snapshots);

    if (error) {
      console.error("Error saving snapshots:", error);
      return NextResponse.json(
        { error: "Failed to save snapshots" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      snapshotCount: snapshots.length,
    });
  } catch (error) {
    console.error("Error creating snapshot:", error);
    return NextResponse.json(
      { error: "Failed to create snapshot" },
      { status: 500 }
    );
  }
}
