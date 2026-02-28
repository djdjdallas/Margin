export function calculateMargins(products, orders, productCosts) {
  // Build a map of productId -> order aggregates
  const revenueMap = {};

  for (const order of orders) {
    for (const item of order.lineItems) {
      if (!item.productId) continue;
      if (!revenueMap[item.productId]) {
        revenueMap[item.productId] = { revenue: 0, units: 0 };
      }
      revenueMap[item.productId].revenue += item.totalPrice;
      revenueMap[item.productId].units += item.quantity;
    }
  }

  // Build cost map from Supabase product_costs table
  const costMap = {};
  for (const cost of productCosts) {
    costMap[cost.shopify_product_id] = {
      shippingCostEstimate: parseFloat(cost.shipping_cost_estimate) || 0,
      notes: cost.notes,
    };
  }

  // Calculate margin for each product
  const results = products.map((product) => {
    const orderData = revenueMap[product.id] || { revenue: 0, units: 0 };
    const customCosts = costMap[product.id] || {
      shippingCostEstimate: 0,
      notes: null,
    };

    // Calculate average COGS from variant cost_per_item
    const variantsWithCost = product.variants.filter(
      (v) => v.costPerItem !== null
    );
    const avgCogs =
      variantsWithCost.length > 0
        ? variantsWithCost.reduce((sum, v) => sum + v.costPerItem, 0) /
          variantsWithCost.length
        : 0;

    // Calculate average price
    const avgPrice =
      product.variants.length > 0
        ? product.variants.reduce((sum, v) => sum + v.price, 0) /
          product.variants.length
        : 0;

    // Total COGS for sold units
    const totalCogs = avgCogs * orderData.units;
    // Total shipping for sold units
    const totalShipping =
      customCosts.shippingCostEstimate * orderData.units;
    // Gross profit
    const grossProfit = orderData.revenue - totalCogs - totalShipping;
    // Margin percentage
    const marginPercent =
      orderData.revenue > 0 ? (grossProfit / orderData.revenue) * 100 : 0;

    return {
      productId: product.id,
      title: product.title,
      handle: product.handle,
      status: product.status,
      image: product.image,
      avgPrice,
      avgCogs,
      shippingCostEstimate: customCosts.shippingCostEstimate,
      totalRevenue: orderData.revenue,
      totalUnits: orderData.units,
      totalCogs,
      totalShipping,
      grossProfit,
      marginPercent: Math.round(marginPercent * 100) / 100,
      hasCogs: variantsWithCost.length > 0,
      notes: customCosts.notes,
      variantCount: product.variants.length,
    };
  });

  // Sort by gross profit descending
  results.sort((a, b) => b.grossProfit - a.grossProfit);

  return results;
}

export function getMarginStatus(marginPercent) {
  if (marginPercent >= 30) return "success";
  if (marginPercent >= 10) return "warning";
  return "danger";
}

export function formatCurrency(amount, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}
