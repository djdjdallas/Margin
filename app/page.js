"use client";

import { AppBridgeProvider } from "@/components/app-bridge-provider";
import { Dashboard } from "@/components/dashboard";

export default function Home() {
  return (
    <AppBridgeProvider>
      <Dashboard />
    </AppBridgeProvider>
  );
}
