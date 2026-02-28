"use client";

// In @shopify/app-bridge-react v4+, App Bridge auto-initializes
// when running inside the Shopify admin. No explicit Provider needed.
// This component serves as a layout wrapper for the embedded app.

export function AppBridgeProvider({ children }) {
  return <>{children}</>;
}
