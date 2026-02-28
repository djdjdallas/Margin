import { NextResponse } from "next/server";
import { validateSession, unauthorizedResponse } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";

export async function GET(request) {
  const { authenticated, shop } = await validateSession(request);
  if (!authenticated) return unauthorizedResponse();

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("product_costs")
    .select("*")
    .eq("shop_id", shop.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to fetch product costs" },
      { status: 500 }
    );
  }

  return NextResponse.json({ costs: data });
}

export async function POST(request) {
  const { authenticated, shop } = await validateSession(request);
  if (!authenticated) return unauthorizedResponse();

  const body = await request.json();
  const { shopify_product_id, shipping_cost_estimate, notes } = body;

  if (!shopify_product_id) {
    return NextResponse.json(
      { error: "shopify_product_id is required" },
      { status: 400 }
    );
  }

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("product_costs")
    .upsert(
      {
        shop_id: shop.id,
        shopify_product_id,
        shipping_cost_estimate: shipping_cost_estimate || 0,
        notes: notes || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "shop_id,shopify_product_id" }
    )
    .select()
    .single();

  if (error) {
    console.error("Error saving product costs:", error);
    return NextResponse.json(
      { error: "Failed to save product costs" },
      { status: 500 }
    );
  }

  return NextResponse.json({ cost: data });
}
