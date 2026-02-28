"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { MarginTable } from "@/components/margin-table";
import { ProductCostEditor } from "@/components/product-cost-editor";
import { UpgradeBanner } from "@/components/upgrade-banner";
import { SummaryCards } from "@/components/summary-cards";
import {
  RefreshCw,
  Download,
  TrendingUp,
  Camera,
} from "lucide-react";

function getShopParam() {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("shop") || "";
}

export function Dashboard() {
  const [margins, setMargins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState("30d");
  const [plan, setPlan] = useState("free");
  const [totalProducts, setTotalProducts] = useState(0);
  const [isLimited, setIsLimited] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [snapshotting, setSnapshotting] = useState(false);

  const shop = getShopParam();

  const fetchMargins = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/margin?shop=${encodeURIComponent(shop)}&period=${period}`
      );
      const data = await res.json();
      if (res.ok) {
        setMargins(data.margins);
        setPlan(data.plan);
        setTotalProducts(data.totalProducts);
        setIsLimited(data.isLimited);
      }
    } catch (err) {
      console.error("Error fetching margins:", err);
    } finally {
      setLoading(false);
    }
  }, [shop, period]);

  useEffect(() => {
    if (shop) {
      fetchMargins();
    }
  }, [shop, fetchMargins]);

  const handleExport = async () => {
    window.open(
      `/api/export?shop=${encodeURIComponent(shop)}&period=${period}`,
      "_blank"
    );
  };

  const handleSnapshot = async () => {
    setSnapshotting(true);
    try {
      await fetch(
        `/api/margin/snapshot?shop=${encodeURIComponent(shop)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ period }),
        }
      );
    } catch (err) {
      console.error("Error creating snapshot:", err);
    } finally {
      setSnapshotting(false);
    }
  };

  const handleUpgrade = async () => {
    try {
      const res = await fetch(
        `/api/billing?shop=${encodeURIComponent(shop)}`,
        { method: "POST" }
      );
      const data = await res.json();
      if (data.confirmationUrl) {
        window.top.location.href = data.confirmationUrl;
      }
    } catch (err) {
      console.error("Error initiating upgrade:", err);
    }
  };

  const handleCostSaved = () => {
    setEditingProduct(null);
    fetchMargins();
  };

  if (!shop) {
    return (
      <div className="flex min-h-screen items-center justify-center p-8">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-6 w-6" />
              Margin Lens
            </CardTitle>
            <CardDescription>
              This app must be accessed from your Shopify admin.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <TrendingUp className="h-6 w-6" />
              Margin Lens
            </h1>
            <p className="text-muted-foreground">
              Per-product profit margin analysis
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="w-[120px]"
            >
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchMargins}
              disabled={loading}
            >
              <RefreshCw
                className={`h-4 w-4 mr-1 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            {plan === "pro" && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExport}
                >
                  <Download className="h-4 w-4 mr-1" />
                  CSV
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSnapshot}
                  disabled={snapshotting}
                >
                  <Camera className="h-4 w-4 mr-1" />
                  Snapshot
                </Button>
              </>
            )}
            <Badge variant={plan === "pro" ? "default" : "secondary"}>
              {plan === "pro" ? "Pro" : "Free"}
            </Badge>
          </div>
        </div>

        {/* Upgrade Banner */}
        {isLimited && (
          <UpgradeBanner
            totalProducts={totalProducts}
            onUpgrade={handleUpgrade}
          />
        )}

        {/* Summary Cards */}
        {!loading && margins.length > 0 && (
          <SummaryCards margins={margins} />
        )}

        {/* Loading state */}
        {loading && (
          <div className="space-y-4">
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i}>
                  <CardHeader className="pb-2">
                    <Skeleton className="h-4 w-[100px]" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-8 w-[80px]" />
                  </CardContent>
                </Card>
              ))}
            </div>
            <Card>
              <CardContent className="p-6">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-12 w-full mb-2" />
                ))}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Margin Table */}
        {!loading && (
          <MarginTable
            margins={margins}
            onEditCost={setEditingProduct}
          />
        )}

        {/* Cost Editor Modal */}
        {editingProduct && (
          <ProductCostEditor
            product={editingProduct}
            shop={shop}
            onSave={handleCostSaved}
            onClose={() => setEditingProduct(null)}
          />
        )}
      </div>
    </div>
  );
}
