import { NextResponse } from "next/server";
import { validateSession, unauthorizedResponse } from "@/lib/session";
import { fetchAllProducts } from "@/lib/shopify-graphql";

export async function GET(request) {
  const { authenticated, shop } = await validateSession(request);

  if (!authenticated) {
    return unauthorizedResponse();
  }

  try {
    const products = await fetchAllProducts(
      shop.shop_domain,
      shop.access_token
    );

    return NextResponse.json({ products });
  } catch (error) {
    console.error("Error fetching products:", error);
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}
