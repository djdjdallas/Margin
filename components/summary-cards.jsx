"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrency } from "@/lib/margin-calculator";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Package,
} from "lucide-react";

export function SummaryCards({ margins }) {
  const totalRevenue = margins.reduce((s, m) => s + m.totalRevenue, 0);
  const totalProfit = margins.reduce((s, m) => s + m.grossProfit, 0);
  const avgMargin =
    margins.length > 0
      ? margins.reduce((s, m) => s + m.marginPercent, 0) / margins.length
      : 0;
  const unprofitable = margins.filter((m) => m.grossProfit < 0).length;

  const cards = [
    {
      title: "Total Revenue",
      value: formatCurrency(totalRevenue),
      icon: DollarSign,
      description: `${margins.length} products analyzed`,
    },
    {
      title: "Gross Profit",
      value: formatCurrency(totalProfit),
      icon: TrendingUp,
      description: totalProfit >= 0 ? "Across all products" : "Net loss",
    },
    {
      title: "Avg Margin",
      value: `${Math.round(avgMargin * 100) / 100}%`,
      icon: TrendingUp,
      description: "Weighted average",
    },
    {
      title: "Unprofitable",
      value: unprofitable.toString(),
      icon: unprofitable > 0 ? TrendingDown : Package,
      description:
        unprofitable > 0
          ? `${unprofitable} product${unprofitable === 1 ? "" : "s"} losing money`
          : "All products profitable",
    },
  ];

  return (
    <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {card.title}
            </CardTitle>
            <card.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{card.value}</div>
            <p className="text-xs text-muted-foreground">
              {card.description}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
