import { NextResponse } from "next/server";
import crypto from "crypto";
import { getSupabase } from "@/lib/supabase";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const shop = searchParams.get("shop");
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const hmac = searchParams.get("hmac");

  // Validate state
  const cookies = request.cookies;
  const savedState = cookies.get("shopify_oauth_state")?.value;

  if (!state || state !== savedState) {
    return NextResponse.json({ error: "Invalid state" }, { status: 403 });
  }

  // Validate HMAC
  const params = new URLSearchParams(searchParams);
  params.delete("hmac");
  params.sort();
  const message = params.toString();
  const generatedHash = crypto
    .createHmac("sha256", process.env.SHOPIFY_API_SECRET)
    .update(message)
    .digest("hex");

  if (
    !crypto.timingSafeEqual(
      Buffer.from(generatedHash, "hex"),
      Buffer.from(hmac, "hex")
    )
  ) {
    return NextResponse.json({ error: "Invalid HMAC" }, { status: 403 });
  }

  // Exchange code for access token
  const tokenResponse = await fetch(
    `https://${shop}/admin/oauth/access_token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: process.env.SHOPIFY_API_KEY,
        client_secret: process.env.SHOPIFY_API_SECRET,
        code,
      }),
    }
  );

  if (!tokenResponse.ok) {
    return NextResponse.json(
      { error: "Failed to get access token" },
      { status: 500 }
    );
  }

  const { access_token, scope } = await tokenResponse.json();

  // Store in Supabase
  const supabase = getSupabase();
  const { error } = await supabase.from("shops").upsert(
    {
      shop_domain: shop,
      access_token,
      scope,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "shop_domain" }
  );

  if (error) {
    console.error("Failed to store shop session:", error);
    return NextResponse.json(
      { error: "Failed to store session" },
      { status: 500 }
    );
  }

  // Redirect into embedded app
  const redirectUrl = `https://${shop}/admin/apps/${process.env.SHOPIFY_API_KEY}`;
  const response = NextResponse.redirect(redirectUrl);
  response.cookies.delete("shopify_oauth_state");

  return response;
}
