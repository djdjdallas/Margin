import { NextResponse } from "next/server";
import { getShopByDomain } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";

const ACTIVE_SUBSCRIPTIONS_QUERY = `
  {
    currentAppInstallation {
      activeSubscriptions {
        id
        name
        status
      }
    }
  }
`;

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const shopDomain = searchParams.get("shop");

  if (!shopDomain) {
    return NextResponse.json({ error: "Missing shop" }, { status: 400 });
  }

  const shop = await getShopByDomain(shopDomain);
  if (!shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }

  try {
    // Verify subscription is active
    const response = await fetch(
      `https://${shopDomain}/admin/api/2024-10/graphql.json`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Shopify-Access-Token": shop.access_token,
        },
        body: JSON.stringify({ query: ACTIVE_SUBSCRIPTIONS_QUERY }),
      }
    );

    const data = await response.json();
    const subscriptions =
      data.data?.currentAppInstallation?.activeSubscriptions || [];

    const hasActiveSub = subscriptions.some(
      (sub) =>
        sub.name === "Margin Lens Pro" && sub.status === "ACTIVE"
    );

    if (hasActiveSub) {
      const supabase = getSupabase();
      await supabase
        .from("shops")
        .update({ plan: "pro", updated_at: new Date().toISOString() })
        .eq("id", shop.id);
    }

    // Redirect back to app
    const redirectUrl = `https://${shopDomain}/admin/apps/${process.env.SHOPIFY_API_KEY}`;
    return NextResponse.redirect(redirectUrl);
  } catch (error) {
    console.error("Error verifying subscription:", error);
    return NextResponse.redirect(
      `https://${shopDomain}/admin/apps/${process.env.SHOPIFY_API_KEY}`
    );
  }
}
