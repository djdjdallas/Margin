CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE shops (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_domain TEXT UNIQUE NOT NULL,
  access_token TEXT NOT NULL,
  scope TEXT NOT NULL,
  plan TEXT DEFAULT 'free',
  installed_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE product_costs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  shopify_product_id TEXT NOT NULL,
  shipping_cost_estimate DECIMAL(10,2) DEFAULT 0,
  notes TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(shop_id, shopify_product_id)
);

CREATE TABLE margin_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  shopify_product_id TEXT NOT NULL,
  product_title TEXT NOT NULL,
  period TEXT NOT NULL,
  total_revenue DECIMAL(10,2) DEFAULT 0,
  total_units INTEGER DEFAULT 0,
  avg_cogs DECIMAL(10,2) DEFAULT 0,
  shipping_cost_estimate DECIMAL(10,2) DEFAULT 0,
  gross_profit DECIMAL(10,2) DEFAULT 0,
  margin_percent DECIMAL(5,2) DEFAULT 0,
  snapped_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(shop_id, shopify_product_id, period, (snapped_at::date))
);

CREATE INDEX idx_margin_snapshots_shop ON margin_snapshots(shop_id, period);
CREATE INDEX idx_product_costs_shop ON product_costs(shop_id);
