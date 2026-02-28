import { verifyShopifyHmac } from "@/lib/verify-hmac";
import { getSupabase } from "@/lib/supabase";

export async function POST(request) {
  const rawBody = await request.text();
  const hmac = request.headers.get("x-shopify-hmac-sha256");

  if (!verifyShopifyHmac(rawBody, hmac)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = JSON.parse(rawBody);
  const shopDomain = body.shop_domain;

  if (shopDomain) {
    const supabase = getSupabase();
    // Delete shop and all associated data (cascading)
    await supabase.from("shops").delete().eq("shop_domain", shopDomain);
    console.log(`Shop data redacted for ${shopDomain}`);
  }

  return Response.json({ success: true }, { status: 200 });
}
