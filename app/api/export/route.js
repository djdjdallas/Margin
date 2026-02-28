import { NextResponse } from "next/server";
import { validateSession, unauthorizedResponse } from "@/lib/session";
import { fetchAllProducts, fetchOrders } from "@/lib/shopify-graphql";
import { calculateMargins, formatCurrency } from "@/lib/margin-calculator";
import { getSupabase } from "@/lib/supabase";

export async function GET(request) {
  const { authenticated, shop } = await validateSession(request);
  if (!authenticated) return unauthorizedResponse();

  if (shop.plan !== "pro") {
    return NextResponse.json(
      { error: "CSV export requires Pro plan" },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const period = searchParams.get("period") || "30d";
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

    // Build CSV
    const headers = [
      "Product",
      "Avg Price",
      "Avg COGS",
      "Shipping Est.",
      "Units Sold",
      "Revenue",
      "Gross Profit",
      "Margin %",
      "Has COGS",
    ];

    const rows = margins.map((m) => [
      `"${m.title.replace(/"/g, '""')}"`,
      formatCurrency(m.avgPrice),
      formatCurrency(m.avgCogs),
      formatCurrency(m.shippingCostEstimate),
      m.totalUnits,
      formatCurrency(m.totalRevenue),
      formatCurrency(m.grossProfit),
      `${m.marginPercent}%`,
      m.hasCogs ? "Yes" : "No",
    ]);

    const csv =
      headers.join(",") +
      "\n" +
      rows.map((row) => row.join(",")).join("\n");

    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="margin-lens-${period}-${new Date().toISOString().split("T")[0]}.csv"`,
      },
    });
  } catch (error) {
    console.error("Error exporting CSV:", error);
    return NextResponse.json(
      { error: "Failed to export CSV" },
      { status: 500 }
    );
  }
}
