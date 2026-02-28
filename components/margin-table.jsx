"use client";

import { useState, useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { formatCurrency, getMarginStatus } from "@/lib/margin-calculator";
import {
  ArrowUpDown,
  Settings2,
  Search,
  AlertTriangle,
} from "lucide-react";

export function MarginTable({ margins, onEditCost }) {
  const [sortField, setSortField] = useState("grossProfit");
  const [sortAsc, setSortAsc] = useState(false);
  const [search, setSearch] = useState("");

  const handleSort = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const filtered = useMemo(() => {
    let items = [...margins];

    if (search) {
      const q = search.toLowerCase();
      items = items.filter((m) => m.title.toLowerCase().includes(q));
    }

    items.sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];
      if (typeof aVal === "string") {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }
      if (aVal < bVal) return sortAsc ? -1 : 1;
      if (aVal > bVal) return sortAsc ? 1 : -1;
      return 0;
    });

    return items;
  }, [margins, sortField, sortAsc, search]);

  const SortButton = ({ field, label }) => (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-3 h-8"
      onClick={() => handleSort(field)}
    >
      {label}
      <ArrowUpDown className="ml-1 h-3 w-3" />
    </Button>
  );

  if (margins.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No Products Found</CardTitle>
          <CardDescription>
            No product data available for the selected period.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Product Margins</CardTitle>
            <CardDescription>
              {filtered.length} of {margins.length} products
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 w-[200px]"
              />
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[250px]">
                <SortButton field="title" label="Product" />
              </TableHead>
              <TableHead>
                <SortButton field="grossProfit" label="Profit" />
              </TableHead>
              <TableHead>
                <SortButton field="marginPercent" label="Margin %" />
              </TableHead>
              <TableHead>
                <SortButton field="totalRevenue" label="Revenue" />
              </TableHead>
              <TableHead>
                <SortButton field="totalUnits" label="Units Sold" />
              </TableHead>
              <TableHead className="w-[80px]">Status</TableHead>
              <TableHead className="w-[60px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((margin) => (
              <TableRow key={margin.productId}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    {margin.image ? (
                      <img
                        src={margin.image}
                        alt={margin.title}
                        className="h-10 w-10 rounded object-cover"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded bg-muted flex items-center justify-center text-xs text-muted-foreground">
                        N/A
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-sm leading-tight">
                        {margin.title}
                      </p>
                      {!margin.hasCogs && (
                        <p className="text-xs text-yellow-600 flex items-center gap-1 mt-0.5">
                          <AlertTriangle className="h-3 w-3" />
                          No COGS set
                        </p>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-sm">
                  {formatCurrency(margin.grossProfit)}
                </TableCell>
                <TableCell>
                  <Badge variant={getMarginStatus(margin.marginPercent)}>
                    {margin.marginPercent}%
                  </Badge>
                </TableCell>
                <TableCell className="font-mono text-sm">
                  {formatCurrency(margin.totalRevenue)}
                </TableCell>
                <TableCell className="font-mono text-sm">
                  {margin.totalUnits}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      margin.status === "ACTIVE" ? "default" : "secondary"
                    }
                  >
                    {margin.status === "ACTIVE" ? "Active" : "Draft"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onEditCost(margin)}
                    title="Edit shipping cost"
                  >
                    <Settings2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
