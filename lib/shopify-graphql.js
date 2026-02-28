const PRODUCTS_QUERY = `
  query GetProducts($first: Int!, $after: String) {
    products(first: $first, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
          title
          handle
          status
          featuredImage {
            url
            altText
          }
          variants(first: 100) {
            edges {
              node {
                id
                title
                price
                inventoryQuantity
                inventoryItem {
                  unitCost {
                    amount
                    currencyCode
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`;

const ORDERS_QUERY = `
  query GetOrders($first: Int!, $after: String, $query: String) {
    orders(first: $first, after: $after, query: $query) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
          createdAt
          lineItems(first: 100) {
            edges {
              node {
                product {
                  id
                }
                quantity
                originalTotalSet {
                  shopMoney {
                    amount
                    currencyCode
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`;

async function shopifyGraphQL(shopDomain, accessToken, query, variables = {}) {
  const response = await fetch(
    `https://${shopDomain}/admin/api/2024-10/graphql.json`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": accessToken,
      },
      body: JSON.stringify({ query, variables }),
    }
  );

  if (!response.ok) {
    throw new Error(`Shopify GraphQL error: ${response.status}`);
  }

  const json = await response.json();

  if (json.errors) {
    throw new Error(`GraphQL errors: ${JSON.stringify(json.errors)}`);
  }

  return json.data;
}

export async function fetchAllProducts(shopDomain, accessToken) {
  const allProducts = [];
  let hasNextPage = true;
  let cursor = null;

  while (hasNextPage) {
    const data = await shopifyGraphQL(shopDomain, accessToken, PRODUCTS_QUERY, {
      first: 50,
      after: cursor,
    });

    const products = data.products.edges.map((edge) => {
      const node = edge.node;
      return {
        id: node.id,
        title: node.title,
        handle: node.handle,
        status: node.status,
        image: node.featuredImage?.url || null,
        imageAlt: node.featuredImage?.altText || null,
        variants: node.variants.edges.map((ve) => ({
          id: ve.node.id,
          title: ve.node.title,
          price: parseFloat(ve.node.price),
          inventoryQuantity: ve.node.inventoryQuantity,
          costPerItem: ve.node.inventoryItem?.unitCost
            ? parseFloat(ve.node.inventoryItem.unitCost.amount)
            : null,
          currencyCode:
            ve.node.inventoryItem?.unitCost?.currencyCode || null,
        })),
      };
    });

    allProducts.push(...products);
    hasNextPage = data.products.pageInfo.hasNextPage;
    cursor = data.products.pageInfo.endCursor;
  }

  return allProducts;
}

export async function fetchOrders(shopDomain, accessToken, daysBack = 30) {
  const sinceDate = new Date();
  sinceDate.setDate(sinceDate.getDate() - daysBack);
  const dateQuery = `created_at:>='${sinceDate.toISOString()}'`;

  const allOrders = [];
  let hasNextPage = true;
  let cursor = null;

  while (hasNextPage) {
    const data = await shopifyGraphQL(shopDomain, accessToken, ORDERS_QUERY, {
      first: 50,
      after: cursor,
      query: dateQuery,
    });

    const orders = data.orders.edges.map((edge) => ({
      id: edge.node.id,
      createdAt: edge.node.createdAt,
      lineItems: edge.node.lineItems.edges.map((li) => ({
        productId: li.node.product?.id || null,
        quantity: li.node.quantity,
        totalPrice: parseFloat(
          li.node.originalTotalSet.shopMoney.amount
        ),
      })),
    }));

    allOrders.push(...orders);
    hasNextPage = data.orders.pageInfo.hasNextPage;
    cursor = data.orders.pageInfo.endCursor;
  }

  return allOrders;
}
