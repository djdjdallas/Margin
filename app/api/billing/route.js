import { NextResponse } from "next/server";
import { validateSession, unauthorizedResponse } from "@/lib/session";

const CREATE_SUBSCRIPTION_MUTATION = `
  mutation AppSubscriptionCreate($name: String!, $returnUrl: URL!, $lineItems: [AppSubscriptionLineItemInput!]!) {
    appSubscriptionCreate(
      name: $name
      returnUrl: $returnUrl
      lineItems: $lineItems
    ) {
      appSubscription {
        id
      }
      confirmationUrl
      userErrors {
        field
        message
      }
    }
  }
`;

export async function POST(request) {
  const { authenticated, shop } = await validateSession(request);
  if (!authenticated) return unauthorizedResponse();

  const returnUrl = `${process.env.SHOPIFY_APP_URL}/api/billing/callback?shop=${shop.shop_domain}`;

  try {
    const response = await fetch(
      `https://${shop.shop_domain}/admin/api/2024-10/graphql.json`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Shopify-Access-Token": shop.access_token,
        },
        body: JSON.stringify({
          query: CREATE_SUBSCRIPTION_MUTATION,
          variables: {
            name: "Margin Lens Pro",
            returnUrl,
            lineItems: [
              {
                plan: {
                  appRecurringPricingDetails: {
                    price: { amount: 29.0, currencyCode: "USD" },
                    interval: "EVERY_30_DAYS",
                  },
                },
              },
            ],
          },
        }),
      }
    );

    const data = await response.json();
    const result = data.data?.appSubscriptionCreate;

    if (result?.userErrors?.length > 0) {
      return NextResponse.json(
        { error: result.userErrors[0].message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      confirmationUrl: result.confirmationUrl,
    });
  } catch (error) {
    console.error("Error creating subscription:", error);
    return NextResponse.json(
      { error: "Failed to create subscription" },
      { status: 500 }
    );
  }
}
