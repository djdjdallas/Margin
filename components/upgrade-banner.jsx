"use client";

import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Zap } from "lucide-react";

export function UpgradeBanner({ totalProducts, onUpgrade }) {
  return (
    <Card className="border-yellow-200 bg-yellow-50">
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-yellow-100 p-2">
            <Zap className="h-5 w-5 text-yellow-600" />
          </div>
          <div>
            <p className="font-medium text-sm">
              You have {totalProducts} products but are viewing only 10
            </p>
            <p className="text-xs text-muted-foreground">
              Upgrade to Pro for unlimited products, CSV export, and
              margin history.
            </p>
          </div>
        </div>
        <Button
          size="sm"
          onClick={onUpgrade}
          className="bg-yellow-600 hover:bg-yellow-700"
        >
          <Zap className="h-4 w-4 mr-1" />
          Upgrade to Pro — $29/mo
        </Button>
      </CardContent>
    </Card>
  );
}
