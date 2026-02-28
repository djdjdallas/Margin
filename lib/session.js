import { getSupabase } from "./supabase";

export async function getShopFromRequest(request) {
  const url = new URL(request.url);
  const shop = url.searchParams.get("shop");

  if (!shop) {
    return null;
  }

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("shops")
    .select("*")
    .eq("shop_domain", shop)
    .single();

  if (error || !data) {
    return null;
  }

  return data;
}

export async function getShopByDomain(shopDomain) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("shops")
    .select("*")
    .eq("shop_domain", shopDomain)
    .single();

  if (error || !data) {
    return null;
  }

  return data;
}

export async function validateSession(request) {
  const shopData = await getShopFromRequest(request);

  if (!shopData) {
    return { authenticated: false, shop: null };
  }

  return { authenticated: true, shop: shopData };
}

export function unauthorizedResponse(message = "Unauthorized") {
  return Response.json({ error: message }, { status: 401 });
}
