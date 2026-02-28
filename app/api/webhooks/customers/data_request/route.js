import { verifyShopifyHmac } from "@/lib/verify-hmac";

export async function POST(request) {
  const rawBody = await request.text();
  const hmac = request.headers.get("x-shopify-hmac-sha256");

  if (!verifyShopifyHmac(rawBody, hmac)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Margin Lens does not store customer personal data.
  // Acknowledge the webhook.
  console.log("Received customers/data_request webhook");

  return Response.json({ success: true }, { status: 200 });
}
